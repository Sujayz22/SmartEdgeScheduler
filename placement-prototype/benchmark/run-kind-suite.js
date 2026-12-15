/*
 * Automated matched-scenario 4-node Kind benchmark suite.
 * Executes matched trials across default kube-scheduler, static_greedy, and smartedge
 * for:
 *   1) cpu_burst_resize: tight 150m CPU quota under bursty HTTP /work load, testing
 *      Kubernetes v1.37 in-place /resize vs eviction vs default.
 *   2) latency_asymmetry_reschedule: tc netem delay on worker3 with measured RTT
 *      annotations, testing controller-selected PlacementIntent + extender enforcement.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const { summarizeLatencies } = require("./run-matched-benchmark");

const ROOT = path.resolve(__dirname, "..", "..");
const KUBECTL = path.join(ROOT, ".tools", "kubectl-v1.37.0.exe");
const KIND = path.join(ROOT, ".tools", "kind.exe");
const KUBECONFIG = process.env.KUBECONFIG || path.join(process.env.TEMP || "/tmp", "smartedge-placement.kubeconfig");
const RESULTS_DIR = path.join(ROOT, "artifacts", "reproduction", "kind-benchmark-suite");

function runCmd(cmd, args, { env = {}, allowFail = false } = {}) {
    const res = spawnSync(cmd, args, {
        cwd: ROOT,
        env: { ...process.env, KUBECONFIG, ...env },
        encoding: "utf8"
    });
    if (res.status !== 0 && !allowFail) {
        throw new Error(`${cmd} ${args.join(" ")} failed (${res.status}): ${res.stderr || res.stdout}`);
    }
    return res;
}

function kubectl(args, opts = {}) {
    return runCmd(KUBECTL, args, opts);
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function applyYaml(yamlText) {
    const res = spawnSync(KUBECTL, ["apply", "-f", "-"], {
        cwd: ROOT,
        env: { ...process.env, KUBECONFIG },
        input: yamlText,
        encoding: "utf8"
    });
    if (res.status !== 0) {
        throw new Error(`kubectl apply failed: ${res.stderr || res.stdout}`);
    }
}

function buildWorkloadYaml({
    replicas = 3,
    schedulerName = "default-scheduler",
    cpuRequest = "100m",
    cpuLimit = "150m",
    latencyTargetMs = "80",
    minAvailable = 2,
    spread = true
}) {
    const spreadBlock = spread ? `
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app: smartedge-http-workload` : "";
    return `apiVersion: apps/v1
kind: Deployment
metadata:
  name: smartedge-http-workload
  namespace: default
spec:
  replicas: ${replicas}
  selector:
    matchLabels:
      app: smartedge-http-workload
  template:
    metadata:
      labels:
        app: smartedge-http-workload
      annotations:
        smartedge.io/latency-target-ms: "${latencyTargetMs}"
    spec:
      terminationGracePeriodSeconds: 2
      schedulerName: ${schedulerName}
      nodeSelector:
        edge-role: worker${spreadBlock}
      containers:
        - name: web
          image: smartedge-http-workload:dev
          imagePullPolicy: Never
          ports:
            - name: http
              containerPort: 8081
          env:
            - name: NODE_NAME
              valueFrom:
                fieldRef:
                  fieldPath: spec.nodeName
          resizePolicy:
            - resourceName: cpu
              restartPolicy: NotRequired
            - resourceName: memory
              restartPolicy: RestartContainer
          readinessProbe:
            httpGet:
              path: /healthz
              port: http
            initialDelaySeconds: 1
            periodSeconds: 2
          resources:
            requests:
              cpu: ${cpuRequest}
              memory: 64Mi
            limits:
              cpu: ${cpuLimit}
              memory: 128Mi
---
apiVersion: v1
kind: Service
metadata:
  name: smartedge-http-workload
  namespace: default
spec:
  selector:
    app: smartedge-http-workload
  ports:
    - name: http
      port: 8081
      targetPort: http
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: smartedge-http-workload
  namespace: default
spec:
  minAvailable: ${minAvailable}
  selector:
    matchLabels:
      app: smartedge-http-workload
`;
}

function clearTc(nodes) {
    for (const node of nodes) {
        runCmd("docker", ["exec", node, "tc", "qdisc", "del", "dev", "eth0", "root"], { allowFail: true });
    }
}

function setTcDelay(node, delayMs) {
    runCmd("docker", ["exec", node, "tc", "qdisc", "replace", "dev", "eth0", "root", "netem", "delay", `${delayMs}ms`]);
}

function measureNodeLatency(nodeName) {
    // Measure real ping RTT from control-plane (where smartedge-http-client runs) to worker internal IP
    const ipOut = kubectl(["get", "node", nodeName, "-o", "jsonpath={.status.addresses[?(@.type=='InternalIP')].address}"]).stdout.trim();
    const out = kubectl([
        "exec", "smartedge-http-client", "--",
        "sh", "-c", `ping -c 5 -W 1 ${ipOut} | tail -n 1`
    ], { allowFail: true }).stdout;
    const match = out.match(/=\s*[0-9.]+\/([0-9.]+)\//);
    const rttMs = match ? Number(Number(match[1]).toFixed(2)) : null;
    if (rttMs !== null) {
        kubectl([
            "annotate", "node", nodeName,
            `smartedge.io/rtt-ms=${rttMs}`,
            `smartedge.io/rtt-observed-at=${new Date().toISOString()}`,
            "--overwrite"
        ]);
    }
    return rttMs;
}

async function waitForPodMetrics(expectedCount, timeoutMs = 45000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        const res = kubectl(["top", "pods", "-l", "app=smartedge-http-workload", "--no-headers"], { allowFail: true });
        if (res.status === 0) {
            const lines = res.stdout.trim().split(/\r?\n/).filter(Boolean);
            if (lines.length >= expectedCount) return true;
        }
        await sleep(3000);
    }
    return false;
}

function runInClusterLoad({ durationSec, workMs, concurrency }) {
    const script = `
const http = require("node:http");
const url = "http://smartedge-http-workload.default.svc.cluster.local:8081/work?ms=${workMs}";
const endAt = Date.now() + ${durationSec} * 1000;
const samples = [];
function reqOnce() {
  const t0 = process.hrtime.bigint();
  return new Promise((resolve) => {
    const req = http.get(url, { agent: false, timeout: 3000, headers: { connection: "close" } }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const latencyMs = Number(process.hrtime.bigint() - t0) / 1e6;
        let parsed = null;
        try { parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch {}
        samples.push({ ok: res.statusCode === 200, latencyMs, node: parsed && parsed.node ? parsed.node : null });
        resolve();
      });
    });
    req.on("timeout", () => { req.destroy(); samples.push({ ok: false, latencyMs: 3000, node: null }); resolve(); });
    req.on("error", () => { samples.push({ ok: false, latencyMs: Number(process.hrtime.bigint() - t0) / 1e6, node: null }); resolve(); });
  });
}
async function worker() {
  while (Date.now() < endAt) {
    await reqOnce();
    await new Promise((r) => setTimeout(r, 20));
  }
}
Promise.all(Array.from({ length: ${concurrency} }, worker)).then(() => {
  process.stdout.write(JSON.stringify(samples));
});
`;
    const res = kubectl(["exec", "smartedge-http-client", "--", "node", "-e", script]);
    return JSON.parse(res.stdout);
}

function startController(extraEnv, logPath) {
    const fd = fs.openSync(logPath, "w");
    const child = spawn(process.execPath, ["placement-prototype/adaptive-rescheduler.js"], {
        cwd: ROOT,
        env: {
            ...process.env,
            KUBECONFIG,
            ENABLE_CLUSTER_ACTIONS: "true",
            USE_KUBERNETES_METRICS: "true",
            CLUSTER_VALIDATION_NAMESPACE: "default",
            CLUSTER_VALIDATION_SELECTOR: "app=smartedge-http-workload",
            SMARTEDGE_LATENCY_TTL_MS: "180000",
            ...extraEnv
        },
        stdio: ["ignore", fd, fd]
    });
    return {
        child,
        closeLog: () => {
            try { fs.closeSync(fd); } catch { /* ignore */ }
        }
    };
}

function resetWorkload() {
    kubectl(["delete", "placementintents", "--all", "-n", "default"], { allowFail: true });
    kubectl(["delete", "deployment", "smartedge-http-workload", "-n", "default", "--ignore-not-found"]);
    kubectl(["delete", "pdb", "smartedge-http-workload", "-n", "default", "--ignore-not-found"]);
    kubectl(["delete", "svc", "smartedge-http-workload", "-n", "default", "--ignore-not-found"]);
    kubectl(["wait", "--for=delete", "pod", "-l", "app=smartedge-http-workload", "-n", "default", "--timeout=60s"], { allowFail: true });
    kubectl(["taint", "nodes", "smartedge-placement-worker", "smartedge.io/warmup-"], { allowFail: true });
}

async function runSingleTrial(scenario, policy, trialIdx, { durationSec = 35 } = {}) {
    const trialDir = path.join(RESULTS_DIR, `${scenario}-${policy}-trial-${trialIdx}`);
    fs.mkdirSync(trialDir, { recursive: true });
    const workers = ["smartedge-placement-worker", "smartedge-placement-worker2", "smartedge-placement-worker3"];

    try {
        resetWorkload();
        clearTc(workers);
        await sleep(2000);

        if (scenario === "cpu_burst_resize") {
            for (const w of workers) {
                measureNodeLatency(w);
            }
            applyYaml(buildWorkloadYaml({
                replicas: 3,
                schedulerName: policy === "default" ? "default-scheduler" : "smartedge-scheduler",
                cpuRequest: "100m",
                cpuLimit: "150m",
                latencyTargetMs: "80",
                minAvailable: 2,
                spread: true
            }));
            kubectl(["rollout", "status", "deployment/smartedge-http-workload", "--timeout=90s"]);
            await waitForPodMetrics(3, 45000);
        } else if (scenario === "latency_asymmetry_reschedule") {
            setTcDelay("smartedge-placement-worker2", 25);
            setTcDelay("smartedge-placement-worker3", 65);
            const measuredRtt = {};
            for (const w of workers) {
                measuredRtt[w] = measureNodeLatency(w);
            }
            // Temporarily taint worker so initial 2 replicas start on worker2 and worker3
            // cleanly via Kubernetes scheduling without spec.nodeName, then remove taint.
            kubectl(["taint", "nodes", "smartedge-placement-worker", "smartedge.io/warmup=true:NoSchedule", "--overwrite"]);
            applyYaml(buildWorkloadYaml({
                replicas: 2,
                schedulerName: policy === "default" ? "default-scheduler" : "smartedge-scheduler",
                cpuRequest: "200m",
                cpuLimit: "400m",
                latencyTargetMs: "45",
                minAvailable: 1,
                spread: true
            }));
            kubectl(["rollout", "status", "deployment/smartedge-http-workload", "--timeout=90s"]);
            kubectl(["taint", "nodes", "smartedge-placement-worker", "smartedge.io/warmup-"]);
            await waitForPodMetrics(2, 45000);
            fs.writeFileSync(path.join(trialDir, "measured-rtt.json"), JSON.stringify(measuredRtt, null, 2));
        } else {
            throw new Error(`Unknown scenario: ${scenario}`);
        }

        const beforePods = JSON.parse(kubectl(["get", "pods", "-l", "app=smartedge-http-workload", "-o", "json"]).stdout);
        const decisionLogPath = path.join(trialDir, "decisions.jsonl");
        const controllerLogPath = path.join(trialDir, "controller.log");
        fs.rmSync(decisionLogPath, { force: true });
        fs.rmSync(controllerLogPath, { force: true });
        let ctrl = null;

        if (policy === "static_greedy") {
            const env = scenario === "cpu_burst_resize"
                ? {
                    SMARTEDGE_PREDICTOR: "ma",
                    SMARTEDGE_ENABLE_RESIZE: "false",
                    SMARTEDGE_CPU_RELATIVE: "true",
                    SMARTEDGE_CPU_THRESHOLD: "45",
                    SMARTEDGE_PREDICTED_THRESHOLD: "45",
                    SMARTEDGE_PERSISTENCE_K: "1",
                    SMARTEDGE_COOLDOWN_MS: "2000",
                    SMARTEDGE_TICK_MS: "3500",
                    SMARTEDGE_MAX_MOVES: "2",
                    SMARTEDGE_DECISION_LOG: decisionLogPath
                }
                : {
                    SMARTEDGE_PREDICTOR: "ma",
                    SMARTEDGE_ENABLE_RESIZE: "false",
                    SMARTEDGE_CPU_RELATIVE: "true",
                    SMARTEDGE_CPU_THRESHOLD: "95",
                    SMARTEDGE_PREDICTED_THRESHOLD: "95",
                    SMARTEDGE_PERSISTENCE_K: "1",
                    SMARTEDGE_COOLDOWN_MS: "2000",
                    SMARTEDGE_TICK_MS: "3500",
                    SMARTEDGE_MAX_MOVES: "1",
                    SMARTEDGE_MIN_SCORE_GAIN: "0.02",
                    SMARTEDGE_DECISION_LOG: decisionLogPath
                };
            ctrl = startController(env, controllerLogPath);
        } else if (policy === "smartedge") {
            const env = scenario === "cpu_burst_resize"
                ? {
                    SMARTEDGE_PREDICTOR: "lstm",
                    SMARTEDGE_ENABLE_RESIZE: "true",
                    SMARTEDGE_CPU_RELATIVE: "true",
                    SMARTEDGE_CPU_THRESHOLD: "45",
                    SMARTEDGE_PREDICTED_THRESHOLD: "45",
                    SMARTEDGE_PERSISTENCE_K: "2",
                    SMARTEDGE_COOLDOWN_MS: "2500",
                    SMARTEDGE_TICK_MS: "3500",
                    SMARTEDGE_MAX_RESIZES: "6",
                    SMARTEDGE_MAX_MOVES: "1",
                    SMARTEDGE_DECISION_LOG: decisionLogPath
                }
                : {
                    SMARTEDGE_PREDICTOR: "lstm",
                    SMARTEDGE_ENABLE_RESIZE: "false",
                    SMARTEDGE_CPU_RELATIVE: "true",
                    SMARTEDGE_CPU_THRESHOLD: "95",
                    SMARTEDGE_PREDICTED_THRESHOLD: "95",
                    SMARTEDGE_PERSISTENCE_K: "2",
                    SMARTEDGE_COOLDOWN_MS: "2500",
                    SMARTEDGE_TICK_MS: "3500",
                    SMARTEDGE_MAX_MOVES: "1",
                    SMARTEDGE_MIN_SCORE_GAIN: "0.02",
                    SMARTEDGE_DECISION_LOG: decisionLogPath
                };
            ctrl = startController(env, controllerLogPath);
        }

        const workMs = scenario === "cpu_burst_resize" ? 22 : 12;
        const concurrency = scenario === "cpu_burst_resize" ? 6 : 4;
        const samples = runInClusterLoad({ durationSec, workMs, concurrency });
        // Split warm-up/adaptation first half vs post-adaptation second half
        const halfIdx = Math.floor(samples.length / 2);
        const fullSummary = summarizeLatencies(samples, 80);
        const postAdaptSummary = summarizeLatencies(samples.slice(halfIdx), 80);

        if (ctrl) {
            ctrl.child.kill("SIGTERM");
            await sleep(500);
            ctrl.closeLog();
        }

        const afterPods = JSON.parse(kubectl(["get", "pods", "-l", "app=smartedge-http-workload", "-o", "json"]).stdout);
        const events = kubectl(["get", "events", "--sort-by=.lastTimestamp"], { allowFail: true }).stdout;

        const decisions = fs.existsSync(decisionLogPath)
            ? fs.readFileSync(decisionLogPath, "utf8").trim().split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l))
            : [];
        const resizes = decisions.filter((d) => d.action === "RESIZE").length;
        const migrations = decisions.filter((d) => d.action === "MIGRATE").length;
        const servedByNode = {};
        for (const s of samples) {
            if (s.node) servedByNode[s.node] = (servedByNode[s.node] || 0) + 1;
        }

        const report = {
            scenario,
            policy,
            trial: trialIdx,
            durationSec,
            workMs,
            concurrency,
            fullSummary,
            postAdaptSummary,
            servedByNode,
            resizes,
            migrations,
            beforeNodes: beforePods.items.map((p) => ({ name: p.metadata.name, node: p.spec.nodeName, limits: p.spec.containers[0].resources.limits })),
            afterNodes: afterPods.items.map((p) => ({ name: p.metadata.name, node: p.spec.nodeName, limits: p.spec.containers[0].resources.limits, restarts: p.status?.containerStatuses?.[0]?.restartCount || 0 })),
            timestamp: new Date().toISOString()
        };
        fs.writeFileSync(path.join(trialDir, "result.json"), JSON.stringify(report, null, 2) + "\n");
        fs.writeFileSync(path.join(trialDir, "events.txt"), events);
        console.log(`[kind-suite] ${scenario} | ${policy} | trial ${trialIdx}: full p95=${fullSummary.p95Ms}ms postAdapt p95=${postAdaptSummary.p95Ms}ms sloViol=${postAdaptSummary.sloViolationRate} resizes=${resizes} moves=${migrations}`);
        return report;
    } finally {
        clearTc(workers);
        resetWorkload();
    }
}

function avg(arr) {
    return arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3)) : null;
}

function sd(arr) {
    if (arr.length < 2) return 0;
    const m = arr.reduce((a, b) => a + b, 0) / arr.length;
    return Number(Math.sqrt(arr.reduce((a, x) => a + (x - m) ** 2, 0) / (arr.length - 1)).toFixed(3));
}

async function main() {
    const trials = Number(process.env.KIND_TRIALS || 3);
    const durationSec = Number(process.env.KIND_DURATION_SEC || 45);
    const scenarios = (process.env.KIND_SCENARIOS || "cpu_burst_resize,latency_asymmetry_reschedule").split(",").map((s) => s.trim()).filter(Boolean);
    const policies = (process.env.KIND_POLICIES || "default,static_greedy,smartedge").split(",").map((s) => s.trim()).filter(Boolean);

    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    const allResults = [];

    for (const scenario of scenarios) {
        for (let t = 1; t <= trials; t += 1) {
            for (const policy of policies) {
                const res = await runSingleTrial(scenario, policy, t, { durationSec });
                allResults.push(res);
            }
        }
    }

    const summary = [];
    for (const scenario of scenarios) {
        for (const policy of policies) {
            const rows = allResults.filter((r) => r.scenario === scenario && r.policy === policy);
            summary.push({
                scenario,
                policy,
                trials: rows.length,
                fullP50Mean: avg(rows.map((r) => r.fullSummary.p50Ms)),
                fullP95Mean: avg(rows.map((r) => r.fullSummary.p95Ms)),
                fullP95Sd: sd(rows.map((r) => r.fullSummary.p95Ms)),
                postAdaptP50Mean: avg(rows.map((r) => r.postAdaptSummary.p50Ms)),
                postAdaptP95Mean: avg(rows.map((r) => r.postAdaptSummary.p95Ms)),
                postAdaptP95Sd: sd(rows.map((r) => r.postAdaptSummary.p95Ms)),
                postAdaptP99Mean: avg(rows.map((r) => r.postAdaptSummary.p99Ms)),
                postAdaptSloViolRateMean: avg(rows.map((r) => r.postAdaptSummary.sloViolationRate)),
                errorRateMean: avg(rows.map((r) => r.fullSummary.errorRate)),
                resizesTotal: rows.reduce((a, r) => a + r.resizes, 0),
                migrationsTotal: rows.reduce((a, r) => a + r.migrations, 0)
            });
        }
    }

    fs.writeFileSync(path.join(RESULTS_DIR, "suite-summary.json"), JSON.stringify({ trials, durationSec, summary, allResults }, null, 2) + "\n");
    const md = [
        "# Four-Node Kind Matched Benchmark Suite",
        "",
        `Cluster: Kind \`smartedge-placement\` (Kubernetes v1.37.0, 1 control-plane + 3 workers on Windows/WSL2 host). Trials per policy: ${trials}; duration per trial: ${durationSec}s.`,
        "",
        "| Scenario | Policy | Full p95 (ms) | Post-Adapt p50 (ms) | Post-Adapt p95 (ms) | Post-Adapt p99 (ms) | Post-Adapt SLO Viol. | Err Rate | Resizes | Migrations |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|",
        ...summary.map((s) => `| ${s.scenario} | ${s.policy} | ${s.fullP95Mean} +/- ${s.fullP95Sd} | ${s.postAdaptP50Mean} | ${s.postAdaptP95Mean} +/- ${s.postAdaptP95Sd} | ${s.postAdaptP99Mean} | ${s.postAdaptSloViolRateMean} | ${s.errorRateMean} | ${s.resizesTotal} | ${s.migrationsTotal} |`)
    ];
    fs.writeFileSync(path.join(RESULTS_DIR, "suite-summary.md"), md.join("\n") + "\n");
    console.log(`[kind-suite] Summary written to ${path.relative(ROOT, RESULTS_DIR)}`);
}

main().catch((err) => {
    console.error(`[kind-suite] Failed: ${err.stack || err.message}`);
    process.exitCode = 1;
});
