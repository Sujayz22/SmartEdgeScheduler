/*
 * Matched-scenario Kind benchmark harness for placement-prototype/.
 * Implements the HTTP latency (p50/p95/p99), SLO violation, in-place /resize,
 * and destination-enforced rescheduling evaluation protocol in
 * artifacts/TITLE_VALIDATION_PROTOCOL.md.
 *
 * Usage:
 *   node placement-prototype/benchmark/run-matched-benchmark.js --policy smartedge --scenario cpu_burst
 */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { spawnSync, spawn } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..", "..");
const OUTPUT_ROOT = path.join(ROOT, "artifacts", "reproduction", "kind-benchmark");

function parseArgs(argv) {
    const get = (flag, fallback) => {
        const idx = argv.indexOf(flag);
        return idx >= 0 && idx + 1 < argv.length ? argv[idx + 1] : fallback;
    };
    return {
        policy: get("--policy", "smartedge"),
        scenario: get("--scenario", "cpu_burst"),
        namespace: get("--namespace", "default"),
        service: get("--service", "smartedge-http-workload"),
        port: Number(get("--port", "18081")),
        sloMs: Number(get("--slo-ms", "80")),
        durationSec: Number(get("--duration-sec", "60")),
        workMs: Number(get("--work-ms", "15")),
        concurrency: Number(get("--concurrency", "4")),
        dryRun: argv.includes("--dry-run")
    };
}

function percentile(sorted, p) {
    if (!sorted.length) return null;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return Number(sorted[idx].toFixed(3));
}

function summarizeLatencies(samples, sloMs) {
    const ok = samples.filter((s) => s.ok).map((s) => s.latencyMs).sort((a, b) => a - b);
    const errors = samples.length - ok.length;
    const sloViolations = ok.filter((ms) => ms > sloMs).length;
    return {
        totalRequests: samples.length,
        successfulRequests: ok.length,
        errorCount: errors,
        errorRate: samples.length ? Number((errors / samples.length).toFixed(4)) : 0,
        p50Ms: percentile(ok, 50),
        p95Ms: percentile(ok, 95),
        p99Ms: percentile(ok, 99),
        meanMs: ok.length ? Number((ok.reduce((a, b) => a + b, 0) / ok.length).toFixed(3)) : null,
        sloTargetMs: sloMs,
        sloViolations,
        sloViolationRate: ok.length ? Number((sloViolations / ok.length).toFixed(4)) : 0
    };
}

function httpGet(url) {
    const start = process.hrtime.bigint();
    return new Promise((resolve) => {
        const req = http.get(url, { timeout: 5000 }, (res) => {
            const chunks = [];
            res.on("data", (c) => chunks.push(c));
            res.on("end", () => {
                const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
                let parsed = null;
                try { parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { /* ignore */ }
                resolve({ ok: res.statusCode === 200, status: res.statusCode, latencyMs, node: parsed?.node || null });
            });
        });
        req.on("timeout", () => {
            req.destroy();
            resolve({ ok: false, status: 0, latencyMs: 5000, node: null });
        });
        req.on("error", () => {
            const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
            resolve({ ok: false, status: 0, latencyMs, node: null });
        });
    });
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runLoadPhase(baseUrl, { durationSec, workMs, concurrency }) {
    const endAt = Date.now() + durationSec * 1000;
    const samples = [];
    async function worker() {
        while (Date.now() < endAt) {
            const res = await httpGet(`${baseUrl}/work?ms=${workMs}`);
            samples.push(res);
            await sleep(25);
        }
    }
    await Promise.all(Array.from({ length: concurrency }, worker));
    return samples;
}

function captureClusterSnapshot(namespace) {
    const pods = spawnSync("kubectl", ["get", "pods", "-n", namespace, "-o", "json"], { encoding: "utf8" });
    const events = spawnSync("kubectl", ["get", "events", "-n", namespace, "--sort-by=.lastTimestamp"], { encoding: "utf8" });
    return {
        podsExit: pods.status,
        podsJson: pods.status === 0 ? JSON.parse(pods.stdout) : null,
        eventsText: events.stdout || events.stderr
    };
}

async function main() {
    const cfg = parseArgs(process.argv.slice(2));
    const runDir = path.join(OUTPUT_ROOT, `${cfg.scenario}-${cfg.policy}-${Date.now()}`);
    fs.mkdirSync(runDir, { recursive: true });

    if (cfg.dryRun) {
        const dryReport = {
            mode: "dry-run",
            config: cfg,
            expectedStages: [
                "Verify kubectl cluster connectivity and Metrics Server",
                "Port-forward service/" + cfg.service + " to localhost:" + cfg.port,
                "Execute matched HTTP /work load trace and record p50/p95/p99 and SLO violations",
                "Capture Pod placements, /resize status, PlacementIntents, and PDB events"
            ]
        };
        fs.writeFileSync(path.join(runDir, "dry-run.json"), JSON.stringify(dryReport, null, 2) + "\n");
        console.log(JSON.stringify(dryReport, null, 2));
        return;
    }

    const pf = spawn("kubectl", ["port-forward", "-n", cfg.namespace, `svc/${cfg.service}`, `${cfg.port}:8081`], {
        stdio: "ignore"
    });
    await sleep(2000);
    try {
        const baseUrl = `http://127.0.0.1:${cfg.port}`;
        const health = await httpGet(`${baseUrl}/healthz`);
        if (!health.ok) {
            throw new Error(`Workload service unreachable at ${baseUrl}/healthz (status=${health.status})`);
        }
        const samples = await runLoadPhase(baseUrl, cfg);
        const summary = summarizeLatencies(samples, cfg.sloMs);
        const snapshot = captureClusterSnapshot(cfg.namespace);
        const nodeCounts = {};
        for (const s of samples) {
            if (s.node) nodeCounts[s.node] = (nodeCounts[s.node] || 0) + 1;
        }
        const report = { config: cfg, summary, servedByNode: nodeCounts, timestamp: new Date().toISOString() };
        fs.writeFileSync(path.join(runDir, "benchmark-report.json"), JSON.stringify(report, null, 2) + "\n");
        fs.writeFileSync(path.join(runDir, "events.txt"), snapshot.eventsText || "");
        if (snapshot.podsJson) {
            fs.writeFileSync(path.join(runDir, "pods.json"), JSON.stringify(snapshot.podsJson, null, 2) + "\n");
        }
        console.log(JSON.stringify(report, null, 2));
    } finally {
        pf.kill();
    }
}

if (require.main === module) {
    main().catch((err) => {
        console.error(`[kind-benchmark] Failed: ${err.stack || err.message}`);
        process.exitCode = 1;
    });
}

module.exports = { summarizeLatencies, percentile };
