const TARGET_NODE_ANNOTATION = "smartedge.io/target-node";
const TARGET_LATENCY_ANNOTATION = "smartedge.io/latency-target-ms";
const NODE_RTT_ANNOTATION = "smartedge.io/rtt-ms";

function parseCpu(value) {
    if (typeof value !== "string") return 0;
    if (value.endsWith("m")) return Number(value.slice(0, -1)) || 0;
    return (Number(value) || 0) * 1000;
}

function parseMemory(value) {
    if (typeof value !== "string") return 0;
    const match = value.match(/^([0-9.]+)(Ki|Mi|Gi|Ti)?$/);
    if (!match) return 0;
    const scale = { Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4 };
    return Number(match[1]) * (scale[match[2]] || 1);
}

function podRequests(pod) {
    const containers = pod?.spec?.containers || [];
    const sum = containers.reduce((totals, container) => {
        const requests = container?.resources?.requests || {};
        totals.cpuMilli += parseCpu(requests.cpu);
        totals.memoryBytes += parseMemory(requests.memory);
        return totals;
    }, { cpuMilli: 0, memoryBytes: 0 });

    // Init containers run sequentially; use the greater of their peak request
    // and the regular-container sum. Restartable init containers are excluded
    // from this small first prototype and are called out in its README.
    const initPeak = (pod?.spec?.initContainers || []).reduce((peak, container) => {
        const requests = container?.resources?.requests || {};
        peak.cpuMilli = Math.max(peak.cpuMilli, parseCpu(requests.cpu));
        peak.memoryBytes = Math.max(peak.memoryBytes, parseMemory(requests.memory));
        return peak;
    }, { cpuMilli: 0, memoryBytes: 0 });

    return {
        cpuMilli: Math.max(sum.cpuMilli, initPeak.cpuMilli),
        memoryBytes: Math.max(sum.memoryBytes, initPeak.memoryBytes)
    };
}

function selectorMatches(pod, node) {
    const selector = pod?.spec?.nodeSelector || {};
    const labels = node?.metadata?.labels || {};
    return Object.entries(selector).every(([key, value]) => labels[key] === value);
}

function scoreCandidates(pod, candidates, weights = {}) {
    const requested = podRequests(pod);
    const w = {
        cpu: Number.isFinite(weights.cpu) ? weights.cpu : 0.55,
        memory: Number.isFinite(weights.memory) ? weights.memory : 0.30,
        latency: Number.isFinite(weights.latency) ? weights.latency : 0.15
    };
    const totalWeight = Object.values(w).reduce((sum, value) => sum + Math.max(0, value), 0);
    if (totalWeight <= 0) throw new Error("At least one scoring weight must be positive");

    const latencyTargetMs = Number(pod?.metadata?.annotations?.[TARGET_LATENCY_ANNOTATION]);
    const results = [];

    for (const candidate of candidates) {
        const node = candidate.node;
        const name = node?.metadata?.name;
        if (!name) continue;
        if (node.spec?.unschedulable || !selectorMatches(pod, node)) continue;
        if (candidate.ready === false) continue;

        const allocCpu = candidate.allocatableCpuMilli;
        const allocMem = candidate.allocatableMemoryBytes;
        const requestedCpu = candidate.requestedCpuMilli || 0;
        const requestedMem = candidate.requestedMemoryBytes || 0;
        if (!(allocCpu > 0 && allocMem > 0)) continue;

        // This is an early planner-side capacity guard. The real scheduler's
        // Filter plugins remain authoritative and may still reject the target.
        if (requestedCpu + requested.cpuMilli > allocCpu ||
            requestedMem + requested.memoryBytes > allocMem) continue;

        const observedCpu = candidate.observedCpuMilli || 0;
        const observedMem = candidate.observedMemoryBytes || 0;
        const projectedCpu = Math.min(1, Math.max(requestedCpu, observedCpu) / allocCpu + requested.cpuMilli / allocCpu);
        const projectedMem = Math.min(1, Math.max(requestedMem, observedMem) / allocMem + requested.memoryBytes / allocMem);
        const quality = {
            cpu: 1 - projectedCpu,
            memory: 1 - projectedMem
        };
        const activeWeights = { cpu: w.cpu, memory: w.memory };

        const latencyMs = Number.isFinite(candidate.latencyMs) ? candidate.latencyMs : null;
        if (latencyMs !== null && latencyTargetMs > 0) {
            quality.latency = Math.max(0, 1 - latencyMs / latencyTargetMs);
            activeWeights.latency = w.latency;
        }

        const denom = Object.values(activeWeights).reduce((sum, value) => sum + Math.max(0, value), 0);
        const score = Object.entries(activeWeights).reduce((sum, [key, value]) =>
            sum + Math.max(0, value) * quality[key], 0) / denom;

        results.push({
            node: name,
            score: Number(score.toFixed(6)),
            projectedCpu: Number(projectedCpu.toFixed(4)),
            projectedMemory: Number(projectedMem.toFixed(4)),
            latencyMs,
            signals: quality
        });
    }

    results.sort((a, b) => b.score - a.score || a.node.localeCompare(b.node));
    return { requested, ranked: results };
}

module.exports = {
    TARGET_NODE_ANNOTATION,
    TARGET_LATENCY_ANNOTATION,
    NODE_RTT_ANNOTATION,
    parseCpu,
    parseMemory,
    podRequests,
    scoreCandidates
};
