const assert = require("node:assert/strict");
const test = require("node:test");

const {
    NODE_RTT_ANNOTATION,
    TARGET_LATENCY_ANNOTATION,
    parseCpu,
    parseMemory,
    podRequests,
    scoreCandidates
} = require("../placement-prototype/scoring");

function makeNode(name, { labels = {}, unschedulable = false } = {}) {
    return {
        metadata: { name, labels },
        spec: { unschedulable }
    };
}

function makePod({ cpu = "100m", memory = "64Mi", nodeSelector = {}, latencyTargetMs = "50" } = {}) {
    return {
        metadata: {
            name: "test-pod",
            namespace: "default",
            annotations: latencyTargetMs ? { [TARGET_LATENCY_ANNOTATION]: latencyTargetMs } : {}
        },
        spec: {
            nodeSelector,
            containers: [{ name: "app", resources: { requests: { cpu, memory } } }]
        }
    };
}

test("parseCpu and parseMemory parse Kubernetes resource quantities", () => {
    assert.equal(parseCpu("500m"), 500);
    assert.equal(parseCpu("2"), 2000);
    assert.equal(parseMemory("128Mi"), 128 * 1024 * 1024);
    assert.equal(parseMemory("2Gi"), 2 * 1024 ** 3);
});

test("podRequests uses max of regular container sum and peak init container", () => {
    const pod = {
        spec: {
            initContainers: [{ resources: { requests: { cpu: "600m", memory: "128Mi" } } }],
            containers: [
                { resources: { requests: { cpu: "200m", memory: "64Mi" } } },
                { resources: { requests: { cpu: "150m", memory: "32Mi" } } }
            ]
        }
    };
    const req = podRequests(pod);
    assert.equal(req.cpuMilli, 600);
    assert.equal(req.memoryBytes, 128 * 1024 * 1024);
});

test("scoreCandidates enforces feasibility filters and renormalizes missing latency", () => {
    const pod = makePod({ cpu: "200m", memory: "128Mi", nodeSelector: { "edge-role": "worker" } });
    const candidates = [
        {
            node: makeNode("w-unschedulable", { labels: { "edge-role": "worker" }, unschedulable: true }),
            ready: true,
            allocatableCpuMilli: 2000,
            allocatableMemoryBytes: 4 * 1024 ** 3,
            requestedCpuMilli: 0,
            requestedMemoryBytes: 0,
            latencyMs: 5
        },
        {
            node: makeNode("w-wrong-label", { labels: { "edge-role": "cloud" } }),
            ready: true,
            allocatableCpuMilli: 2000,
            allocatableMemoryBytes: 4 * 1024 ** 3,
            requestedCpuMilli: 0,
            requestedMemoryBytes: 0,
            latencyMs: 5
        },
        {
            node: makeNode("w-full", { labels: { "edge-role": "worker" } }),
            ready: true,
            allocatableCpuMilli: 500,
            allocatableMemoryBytes: 4 * 1024 ** 3,
            requestedCpuMilli: 400,
            requestedMemoryBytes: 0,
            latencyMs: 5
        },
        {
            node: makeNode("w-missing-lat", { labels: { "edge-role": "worker" } }),
            ready: true,
            allocatableCpuMilli: 2000,
            allocatableMemoryBytes: 4 * 1024 ** 3,
            requestedCpuMilli: 200,
            requestedMemoryBytes: 256 * 1024 ** 2,
            latencyMs: null
        },
        {
            node: makeNode("w-low-lat", { labels: { "edge-role": "worker" } }),
            ready: true,
            allocatableCpuMilli: 2000,
            allocatableMemoryBytes: 4 * 1024 ** 3,
            requestedCpuMilli: 200,
            requestedMemoryBytes: 256 * 1024 ** 2,
            latencyMs: 8
        }
    ];

    const plan = scoreCandidates(pod, candidates);
    assert.deepEqual(plan.ranked.map((r) => r.node), ["w-low-lat", "w-missing-lat"]);
    // For w-missing-lat, latency weight is omitted and CPU/memory weights renormalize cleanly
    assert.equal(plan.ranked[0].latencyMs, 8);
    assert.equal(plan.ranked[1].latencyMs, null);
    assert.ok(plan.ranked[1].score > 0.8 && plan.ranked[1].score <= 1);
});

test("scoreCandidates breaks exact ties deterministically by node name", () => {
    const pod = makePod({ latencyTargetMs: "" });
    const mk = (name) => ({
        node: makeNode(name),
        ready: true,
        allocatableCpuMilli: 2000,
        allocatableMemoryBytes: 4 * 1024 ** 3,
        requestedCpuMilli: 200,
        requestedMemoryBytes: 256 * 1024 ** 2,
        latencyMs: null
    });
    const plan = scoreCandidates(pod, [mk("worker-b"), mk("worker-a")]);
    assert.deepEqual(plan.ranked.map((r) => r.node), ["worker-a", "worker-b"]);
    assert.equal(plan.ranked[0].score, plan.ranked[1].score);
});
