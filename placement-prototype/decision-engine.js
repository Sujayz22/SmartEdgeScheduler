const { NODE_RTT_ANNOTATION, TARGET_LATENCY_ANNOTATION, parseCpu } = require("./scoring");

const RTT_OBSERVED_AT_ANNOTATION = "smartedge.io/rtt-observed-at";

function extractFreshLatencyMs(node, nowMs = Date.now(), ttlMs = 30000) {
    const rawRtt = node?.metadata?.annotations?.[NODE_RTT_ANNOTATION];
    const latencyMs = rawRtt === undefined || rawRtt === "" ? null : Number(rawRtt);
    if (!Number.isFinite(latencyMs) || latencyMs <= 0) {
        return null;
    }

    const observedAt = node?.metadata?.annotations?.[RTT_OBSERVED_AT_ANNOTATION];
    if (observedAt !== undefined && observedAt !== "") {
        const parsedMs = Date.parse(observedAt);
        if (!Number.isFinite(parsedMs) || (ttlMs > 0 && nowMs - parsedMs > ttlMs)) {
            return null;
        }
    }

    return latencyMs;
}

function updateAdaptiveThreshold(tracker, observedCpu, {
    alpha = 0.2,
    kSigma = 1.25,
    minThreshold = 35,
    maxThreshold = 85,
    freezeAboveThreshold = true
} = {}) {
    if (!Number.isFinite(observedCpu)) {
        return tracker.threshold;
    }
    if (!tracker.initialized) {
        tracker.ema = observedCpu;
        tracker.variance = 0;
        tracker.initialized = true;
        tracker.threshold = Math.max(minThreshold, Math.min(maxThreshold, observedCpu + 10));
        return tracker.threshold;
    }
    if (freezeAboveThreshold && observedCpu >= tracker.threshold) {
        return tracker.threshold;
    }
    const nextEma = alpha * observedCpu + (1 - alpha) * tracker.ema;
    const diff = observedCpu - nextEma;
    const nextVar = alpha * diff * diff + (1 - alpha) * tracker.variance;
    tracker.ema = nextEma;
    tracker.variance = nextVar;
    const raw = nextEma + kSigma * Math.sqrt(Math.max(0, nextVar));
    tracker.threshold = Number(Math.max(minThreshold, Math.min(maxThreshold, raw)).toFixed(2));
    return tracker.threshold;
}

function computeResizePlan(pod, candidateNode, cpuPercent, predictedPercent, {
    resizeCpuThreshold = 35,
    resizePredictedThreshold = 40,
    stepCpuMilli = 150,
    maxCpuRequestMilli = 800,
    maxCpuLimitMilli = 1000,
    limitMultiplier = 1.5
} = {}) {
    const triggered = cpuPercent >= resizeCpuThreshold || predictedPercent >= resizePredictedThreshold;
    if (!triggered) {
        return { shouldResize: false, reason: "below_resize_threshold" };
    }

    const container = pod?.spec?.containers?.[0];
    if (!container?.name) {
        return { shouldResize: false, reason: "missing_container" };
    }

    const currentReqMilli = parseCpu(container.resources?.requests?.cpu || "0");
    const currentLimMilli = parseCpu(container.resources?.limits?.cpu || "0");
    if (currentReqMilli >= maxCpuRequestMilli) {
        return { shouldResize: false, reason: "at_max_request_cap" };
    }

    const headroomMilli = Math.max(
        0,
        (candidateNode?.allocatableCpuMilli || 0) - (candidateNode?.requestedCpuMilli || 0)
    );
    const nextReqMilli = Math.min(maxCpuRequestMilli, currentReqMilli + stepCpuMilli);
    const deltaMilli = nextReqMilli - currentReqMilli;
    if (deltaMilli <= 0 || headroomMilli < deltaMilli) {
        return { shouldResize: false, reason: "insufficient_node_headroom" };
    }

    const targetLimitMilli = Math.min(
        maxCpuLimitMilli,
        Math.max(currentLimMilli, Math.round(nextReqMilli * limitMultiplier))
    );

    return {
        shouldResize: true,
        containerName: container.name,
        fromRequestMilli: currentReqMilli,
        toRequestMilli: nextReqMilli,
        fromLimitMilli: currentLimMilli,
        toLimitMilli: targetLimitMilli,
        deltaMilli
    };
}

function evaluateRescheduleDecision({
    pod,
    sourceNode,
    cpuPercent,
    predictedPercent,
    ranked = [],
    minScoreGain = 0.03,
    persistenceMap,
    persistenceK = 2,
    cooldownMs = 30000,
    nowMs = Date.now(),
    lastMoveMs = 0,
    cpuThreshold = 35,
    predictedThreshold = 40,
    sourceLatencyMs = null
}) {
    const podUid = pod?.metadata?.uid || pod?.metadata?.name || "unknown";
    const latencyTargetMs = Number(pod?.metadata?.annotations?.[TARGET_LATENCY_ANNOTATION] || 0);
    const loadTriggered = cpuPercent >= cpuThreshold || predictedPercent >= predictedThreshold;
    const latencyTriggered = sourceLatencyMs !== null && latencyTargetMs > 0 && sourceLatencyMs > latencyTargetMs;

    if (!loadTriggered && !latencyTriggered) {
        persistenceMap?.set(podUid, 0);
        return { action: "HOLD", reason: "within_thresholds", consecutiveCount: 0, destination: null };
    }

    const current = ranked.find((item) => item.node === sourceNode);
    const destination = ranked.find(
        (item) => item.node !== sourceNode && (!current || item.score >= current.score + minScoreGain)
    ) || null;

    if (!destination) {
        persistenceMap?.set(podUid, 0);
        return { action: "HOLD", reason: "no_better_feasible_destination", consecutiveCount: 0, destination: null };
    }

    const consecutiveCount = (persistenceMap?.get(podUid) || 0) + 1;
    persistenceMap?.set(podUid, consecutiveCount);

    if (consecutiveCount < persistenceK) {
        return { action: "HOLD", reason: "awaiting_persistence", consecutiveCount, destination };
    }

    if (nowMs - lastMoveMs < cooldownMs) {
        return { action: "HOLD", reason: "cooldown_active", consecutiveCount, destination };
    }

    persistenceMap?.set(podUid, 0);
    return {
        action: "MIGRATE",
        reason: latencyTriggered && !loadTriggered ? "latency_slo_exceeded" : "sustained_load_and_margin",
        consecutiveCount,
        destination,
        scoreGain: current ? Number((destination.score - current.score).toFixed(6)) : destination.score
    };
}

module.exports = {
    RTT_OBSERVED_AT_ANNOTATION,
    extractFreshLatencyMs,
    updateAdaptiveThreshold,
    computeResizePlan,
    evaluateRescheduleDecision
};
