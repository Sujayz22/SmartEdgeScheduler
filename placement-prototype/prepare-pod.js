const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const k8s = require("@kubernetes/client-node");
const { loadKubeConfig } = require("../kube-config");
const {
    TARGET_NODE_ANNOTATION,
    TARGET_LATENCY_ANNOTATION,
    NODE_RTT_ANNOTATION,
    parseCpu,
    parseMemory,
    podRequests,
    scoreCandidates
} = require("./scoring");

function unwrap(response) {
    return response?.body || response;
}

function tolerated(taint, tolerations = []) {
    return tolerations.some((toleration) => {
        if (toleration.effect && toleration.effect !== taint.effect) return false;
        const operator = toleration.operator || "Equal";
        if (operator === "Exists") {
            return !toleration.key || toleration.key === taint.key;
        }
        return operator === "Equal" && toleration.key === taint.key && toleration.value === taint.value;
    });
}

function conditionReady(node) {
    return (node.status?.conditions || []).some((condition) =>
        condition.type === "Ready" && condition.status === "True");
}

function parseArgs(argv) {
    const apply = argv.includes("--apply");
    const file = argv.find((arg) => arg !== "--apply");
    if (!file) throw new Error("usage: node placement-prototype/prepare-pod.js <pod.json> [--apply]");
    return { file: path.resolve(file), apply };
}

async function main() {
    const { file, apply } = parseArgs(process.argv.slice(2));
    const pod = JSON.parse(fs.readFileSync(file, "utf8"));
    if (pod?.apiVersion !== "v1" || pod?.kind !== "Pod") throw new Error("input must be a core/v1 Pod JSON manifest");
    if (pod.spec?.nodeName) throw new Error("input Pod must not set spec.nodeName");

    pod.metadata ||= {};
    pod.metadata.namespace ||= "default";
    pod.metadata.name ||= `${pod.metadata.generateName || "smartedge-placement-"}${crypto.randomBytes(3).toString("hex")}`;
    pod.spec ||= {};

    const kc = loadKubeConfig("placement-planner");
    if (!kc) throw new Error("Kubernetes configuration is unavailable");
    const coreApi = kc.makeApiClient(k8s.CoreV1Api);
    const customApi = kc.makeApiClient(k8s.CustomObjectsApi);
    const [nodeResponse, podResponse, metricsResponse] = await Promise.all([
        coreApi.listNode({}),
        coreApi.listPodForAllNamespaces({}),
        customApi.listClusterCustomObject({ group: "metrics.k8s.io", version: "v1beta1", plural: "nodes" })
    ]);
    const nodes = unwrap(nodeResponse)?.items || [];
    const runningPods = unwrap(podResponse)?.items || [];
    const nodeMetrics = unwrap(metricsResponse)?.items || [];
    const metricsByNode = new Map(nodeMetrics.map((metric) => [metric.metadata?.name, metric]));

    const requestedByNode = new Map();
    for (const existing of runningPods) {
        if (!existing.spec?.nodeName || ["Succeeded", "Failed"].includes(existing.status?.phase)) continue;
        const total = requestedByNode.get(existing.spec.nodeName) || { cpuMilli: 0, memoryBytes: 0 };
        const demand = podRequests(existing);
        total.cpuMilli += demand.cpuMilli;
        total.memoryBytes += demand.memoryBytes;
        requestedByNode.set(existing.spec.nodeName, total);
    }

    const demand = podRequests(pod);
    const candidates = nodes.map((node) => {
        const name = node.metadata?.name;
        const allocatable = node.status?.allocatable || {};
        const requested = requestedByNode.get(name) || { cpuMilli: 0, memoryBytes: 0 };
        const usage = metricsByNode.get(name)?.usage || {};
        const taints = (node.spec?.taints || []).filter((taint) => ["NoSchedule", "NoExecute"].includes(taint.effect));
        const taintsAllowed = taints.every((taint) => tolerated(taint, pod.spec?.tolerations));
        const latencyAnnotation = node.metadata?.annotations?.[NODE_RTT_ANNOTATION];
        const latencyMs = latencyAnnotation === undefined ? null : Number(latencyAnnotation);

        return {
            node,
            ready: conditionReady(node) && taintsAllowed,
            allocatableCpuMilli: parseCpu(allocatable.cpu),
            allocatableMemoryBytes: parseMemory(allocatable.memory),
            requestedCpuMilli: requested.cpuMilli,
            requestedMemoryBytes: requested.memoryBytes,
            observedCpuMilli: parseCpu(usage.cpu),
            observedMemoryBytes: parseMemory(usage.memory),
            latencyMs: Number.isFinite(latencyMs) ? latencyMs : null
        };
    });

    const plan = scoreCandidates(pod, candidates, {
        cpu: Number(process.env.WEIGHT_CPU ?? 0.55),
        memory: Number(process.env.WEIGHT_MEMORY ?? 0.30),
        latency: Number(process.env.WEIGHT_LATENCY ?? 0.15)
    });
    if (!plan.ranked.length) throw new Error("no candidate passed readiness, selector, and request-capacity prechecks");

    const chosen = plan.ranked[0];
    pod.metadata.annotations = {
        ...(pod.metadata.annotations || {}),
        [TARGET_NODE_ANNOTATION]: chosen.node,
        "smartedge.io/decision-id": crypto.randomUUID()
    };
    pod.spec.schedulerName = process.env.SMARTEDGE_SCHEDULER_NAME || "smartedge-scheduler";

    const report = {
        decision: chosen,
        rankedCandidates: plan.ranked,
        requested: demand,
        pod: `${pod.metadata.namespace}/${pod.metadata.name}`,
        schedulerName: pod.spec.schedulerName,
        mode: apply ? "apply" : "dry-run"
    };

    if (!apply) {
        process.stdout.write(`${JSON.stringify({ ...report, manifest: pod }, null, 2)}\n`);
        return;
    }

    const created = unwrap(await coreApi.createNamespacedPod({ namespace: pod.metadata.namespace, body: pod }));
    process.stdout.write(`${JSON.stringify({ ...report, createdName: created.metadata?.name, chosenNode: chosen.node }, null, 2)}\n`);
}

main().catch((error) => {
    console.error(`[placement-planner] ${error.stack || error.message}`);
    process.exitCode = 1;
});
