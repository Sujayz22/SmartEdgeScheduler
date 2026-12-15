const assert = require("node:assert/strict");
const test = require("node:test");

const {
    RTT_OBSERVED_AT_ANNOTATION,
    extractFreshLatencyMs,
    updateAdaptiveThreshold,
    computeResizePlan,
    evaluateRescheduleDecision
} = require("../placement-prototype/decision-engine");
const { summarizeLatencies, percentile } = require("../placement-prototype/benchmark/run-matched-benchmark");
const { NODE_RTT_ANNOTATION, TARGET_LATENCY_ANNOTATION } = require("../placement-prototype/scoring");

test("extractFreshLatencyMs rejects stale or invalid RTT annotations", () => {
    const now = Date.parse("2026-12-15T10:00:00Z");
    const freshNode = {
        metadata: {
            annotations: {
                [NODE_RTT_ANNOTATION]: "12",
                [RTT_OBSERVED_AT_ANNOTATION]: "2026-12-15T09:59:45Z"
            }
        }
    };
    const staleNode = {
        metadata: {
            annotations: {
                [NODE_RTT_ANNOTATION]: "12",
                [RTT_OBSERVED_AT_ANNOTATION]: "2026-12-15T09:58:00Z"
            }
        }
    };
    assert.equal(extractFreshLatencyMs(freshNode, now, 30000), 12);
    assert.equal(extractFreshLatencyMs(staleNode, now, 30000), null);
});

test("updateAdaptiveThreshold freezes baseline during overload episodes", () => {
    const tracker = { initialized: false, ema: 0, variance: 0, threshold: 50 };
    updateAdaptiveThreshold(tracker, 30);
    const baselineThreshold = tracker.threshold;
    updateAdaptiveThreshold(tracker, 32);
    const updated = tracker.threshold;
    // Overload spike should not inflate the threshold upward when frozen
    const duringOverload = updateAdaptiveThreshold(tracker, 95);
    assert.equal(duringOverload, updated);
    assert.ok(baselineThreshold >= 35);
});

test("computeResizePlan respects node headroom and request caps", () => {
    const pod = {
        spec: {
            containers: [{ name: "app", resources: { requests: { cpu: "200m" }, limits: { cpu: "500m" } } }]
        }
    };
    const plan = computeResizePlan(pod, { allocatableCpuMilli: 2000, requestedCpuMilli: 600 }, 60, 55, {
        resizeCpuThreshold: 40,
        stepCpuMilli: 150,
        maxCpuRequestMilli: 600
    });
    assert.equal(plan.shouldResize, true);
    assert.equal(plan.fromRequestMilli, 200);
    assert.equal(plan.toRequestMilli, 350);
    assert.equal(plan.toLimitMilli, 525);

    const blocked = computeResizePlan(pod, { allocatableCpuMilli: 700, requestedCpuMilli: 600 }, 60, 55, {
        resizeCpuThreshold: 40,
        stepCpuMilli: 150
    });
    assert.equal(blocked.shouldResize, false);
    assert.equal(blocked.reason, "insufficient_node_headroom");
});

test("evaluateRescheduleDecision enforces K-sample persistence and cooldown", () => {
    const pod = {
        metadata: { uid: "u1", name: "pod-1", annotations: { [TARGET_LATENCY_ANNOTATION]: "50" } }
    };
    const ranked = [
        { node: "worker-1", score: 0.92 },
        { node: "worker-2", score: 0.85 }
    ];
    const persistenceMap = new Map();
    const t0 = 100000;

    // Sample 1: awaiting persistence (K=2)
    const d1 = evaluateRescheduleDecision({
        pod, sourceNode: "worker-2", cpuPercent: 55, predictedPercent: 60,
        ranked, minScoreGain: 0.03, persistenceMap, persistenceK: 2,
        cooldownMs: 30000, nowMs: t0, lastMoveMs: 0
    });
    assert.equal(d1.action, "HOLD");
    assert.equal(d1.reason, "awaiting_persistence");

    // Sample 2 within cooldown: blocked by cooldown
    const d2Cooldown = evaluateRescheduleDecision({
        pod, sourceNode: "worker-2", cpuPercent: 55, predictedPercent: 60,
        ranked, minScoreGain: 0.03, persistenceMap, persistenceK: 2,
        cooldownMs: 30000, nowMs: t0 + 5000, lastMoveMs: t0 - 10000
    });
    assert.equal(d2Cooldown.action, "HOLD");
    assert.equal(d2Cooldown.reason, "cooldown_active");

    // Sample 3 after cooldown expires: MIGRATE triggered
    const d3 = evaluateRescheduleDecision({
        pod, sourceNode: "worker-2", cpuPercent: 55, predictedPercent: 60,
        ranked, minScoreGain: 0.03, persistenceMap, persistenceK: 2,
        cooldownMs: 30000, nowMs: t0 + 35000, lastMoveMs: t0 - 10000
    });
    assert.equal(d3.action, "MIGRATE");
    assert.equal(d3.destination.node, "worker-1");
});

test("summarizeLatencies computes p50, p95, p99, errorRate, and SLO violations", () => {
    const samples = [
        ...Array.from({ length: 18 }, (_, i) => ({ ok: true, latencyMs: 10 + i * 2 })),
        { ok: true, latencyMs: 95 },
        { ok: false, latencyMs: 5000 }
    ];
    const summary = summarizeLatencies(samples, 80);
    assert.equal(summary.totalRequests, 20);
    assert.equal(summary.successfulRequests, 19);
    assert.equal(summary.errorCount, 1);
    assert.equal(summary.sloViolations, 1);
    assert.equal(summary.p99Ms, 95);
    assert.equal(percentile([10, 20, 30, 40], 50), 20);
});
