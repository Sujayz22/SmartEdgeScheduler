/*
 * Isolated prototype controller for a single, controller-owned Pod move.
 * The Analyze phase uses observed CPU plus a moving-average forecast. The
 * Plan phase ranks feasible nodes; a durable PlacementIntent tells the
 * extender which exact node must receive the replacement. Eviction uses the
 * Kubernetes Eviction API so PodDisruptionBudgets are honored.
 */
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const k8s = require("@kubernetes/client-node");
const { loadKubeConfig } = require("../kube-config");
const { createLSTM, predictLoad, updatePredictor } = require("../lstm");
const {
    parseCpu,
    parseMemory,
    podRequests,
    scoreCandidates
} = require("./scoring");
const {
    extractFreshLatencyMs,
    updateAdaptiveThreshold,
    computeResizePlan,
    evaluateRescheduleDecision
} = require("./decision-engine");

const NAMESPACE = process.env.CLUSTER_VALIDATION_NAMESPACE || "default";
const SELECTOR = process.env.CLUSTER_VALIDATION_SELECTOR || "app=smartedge-cpu-burner";
const TICK_MS = Number(process.env.SMARTEDGE_TICK_MS || 5000);
// Metrics Server reports CPU in cores; the percentage below is measured
// against one core. A 35% default is attainable for the 500m-limited sample.
const CPU_THRESHOLD = Number(process.env.SMARTEDGE_CPU_THRESHOLD || 35);
const PREDICTED_THRESHOLD = Number(process.env.SMARTEDGE_PREDICTED_THRESHOLD || 40);
const MIN_SCORE_GAIN = Number(process.env.SMARTEDGE_MIN_SCORE_GAIN || 0.03);
const INTENT_TTL_MS = Number(process.env.SMARTEDGE_INTENT_TTL_MS || 180000);
const MAX_MOVES = Number(process.env.SMARTEDGE_MAX_MOVES || 1);
const MAX_RESIZES = Number(process.env.SMARTEDGE_MAX_RESIZES || 3);
const ENABLE_RESIZE = process.env.SMARTEDGE_ENABLE_RESIZE === "true";
const USE_LSTM_PREDICTOR = process.env.SMARTEDGE_PREDICTOR === "lstm";
const USE_ADAPTIVE_THRESHOLD = process.env.SMARTEDGE_ADAPTIVE_THRESHOLD === "true";
const USE_RELATIVE_CPU = process.env.SMARTEDGE_CPU_RELATIVE === "true";
const PERSISTENCE_K = Math.max(1, Number(process.env.SMARTEDGE_PERSISTENCE_K || 1));
const COOLDOWN_MS = Math.max(0, Number(process.env.SMARTEDGE_COOLDOWN_MS || 0));
const LATENCY_TTL_MS = Math.max(0, Number(process.env.SMARTEDGE_LATENCY_TTL_MS || 30000));
const DECISION_LOG_PATH = process.env.SMARTEDGE_DECISION_LOG || "";
const GROUP = "scheduling.smartedge.io";
const VERSION = "v1alpha1";
const PLURAL = "placementintents";

if (process.env.ENABLE_CLUSTER_ACTIONS !== "true") {
    throw new Error("Set ENABLE_CLUSTER_ACTIONS=true to enable the isolated prototype's Eviction API calls.");
}
if (process.env.USE_KUBERNETES_METRICS !== "true") {
    throw new Error("Set USE_KUBERNETES_METRICS=true; modeled/simulator signals are not accepted by this controller.");
}

function unwrap(response) { return response?.body || response; }
function ownerOf(pod) { return (pod.metadata?.ownerReferences || []).find((owner) => owner.controller) || null; }
function intentName(uid) { return `pi-${String(uid).toLowerCase().replace(/[^a-z0-9.-]/g, "-")}`; }
function cpuCores(value) {
    const text = String(value || "0");
    if (text.endsWith("n")) return Number(text.slice(0, -1)) / 1e9;
    if (text.endsWith("u")) return Number(text.slice(0, -1)) / 1e6;
    if (text.endsWith("m")) return Number(text.slice(0, -1)) / 1000;
    return Number(text);
}
function isReady(pod) {
    return pod.status?.phase === "Running" && (pod.status?.conditions || []).some((condition) => condition.type === "Ready" && condition.status === "True");
}
function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

const kc = loadKubeConfig("smartedge-adaptive-rescheduler");
if (!kc) throw new Error("Kubeconfig unavailable");
const core = kc.makeApiClient(k8s.CoreV1Api);
const custom = kc.makeApiClient(k8s.CustomObjectsApi);
const forecastHistory = new Map();
const lstmModels = new Map();
const persistenceMap = new Map();
const thresholdTrackers = new Map();
let lastMoveMs = 0;
let lastResizeMs = 0;
let completedMoves = 0;
let completedResizes = 0;

function logDecision(entry) {
    if (!DECISION_LOG_PATH) return;
    fs.mkdirSync(path.dirname(DECISION_LOG_PATH), { recursive: true });
    fs.appendFileSync(DECISION_LOG_PATH, JSON.stringify({ ts: new Date().toISOString(), ...entry }) + "\n", "utf8");
}

async function readState() {
    const [nodesResponse, podsResponse, allPodsResponse, podMetricsResponse, nodeMetricsResponse] = await Promise.all([
        core.listNode({}),
        core.listNamespacedPod({ namespace: NAMESPACE, labelSelector: SELECTOR }),
        core.listPodForAllNamespaces({}),
        custom.listNamespacedCustomObject({ group: "metrics.k8s.io", version: "v1beta1", namespace: NAMESPACE, plural: "pods", labelSelector: SELECTOR }),
        custom.listClusterCustomObject({ group: "metrics.k8s.io", version: "v1beta1", plural: "nodes" })
    ]);
    return {
        nodes: unwrap(nodesResponse).items || [],
        pods: unwrap(podsResponse).items || [],
        allPods: unwrap(allPodsResponse).items || [],
        podMetrics: unwrap(podMetricsResponse).items || [],
        nodeMetrics: unwrap(nodeMetricsResponse).items || []
    };
}

function cpuPercentByPod(metrics, pods) {
    const podByName = new Map((pods || []).map((p) => [p.metadata?.name, p]));
    return new Map(metrics.map((podMetric) => {
        const name = podMetric.metadata?.name;
        const usedCores = (podMetric.containers || []).reduce((sum, container) => sum + cpuCores(container.usage?.cpu), 0);
        if (USE_RELATIVE_CPU) {
            const pod = podByName.get(name);
            const limitMilli = (pod?.spec?.containers || []).reduce((sum, c) => sum + parseCpu(c?.resources?.limits?.cpu || "0"), 0);
            if (limitMilli > 0) {
                return [name, (usedCores * 1000 / limitMilli) * 100];
            }
        }
        return [name, usedCores * 100];
    }));
}

async function listIntents() {
    const response = await custom.listNamespacedCustomObject({ group: GROUP, version: VERSION, namespace: NAMESPACE, plural: PLURAL });
    return unwrap(response).items || [];
}

async function deleteIntent(name) {
    await custom.deleteNamespacedCustomObject({ group: GROUP, version: VERSION, namespace: NAMESPACE, plural: PLURAL, name });
}

async function recoverIntent(intent, pods) {
    const spec = intent.spec;
    const currentSource = pods.find((pod) => pod.metadata?.uid === spec.sourcePodUID);
    if (Date.parse(spec.expiresAt) <= Date.now()) {
        console.error(`[recovery] intent ${intent.metadata.name} expired; deleting stale intent`);
        await deleteIntent(intent.metadata.name);
        return;
    }
    if (currentSource) {
        if (currentSource.metadata?.deletionTimestamp) {
            console.log(`[recovery] source ${currentSource.metadata.name} is terminating; waiting for the replacement`);
            return;
        }
        // An eviction may have been rejected by a PDB or the process may have
        // stopped between intent creation and eviction. Retry only that Pod.
        try {
            await core.createNamespacedPodEviction({
                namespace: NAMESPACE,
                name: currentSource.metadata.name,
                body: { apiVersion: "policy/v1", kind: "Eviction", metadata: { name: currentSource.metadata.name, namespace: NAMESPACE } }
            });
            console.log(`[recovery] retried PDB-aware eviction for ${currentSource.metadata.name}`);
        } catch (error) {
            const status = error.statusCode || error.response?.statusCode;
            if (status === 429) console.warn(`[recovery] PDB currently blocks ${currentSource.metadata.name}; will retry next tick`);
            else throw error;
        }
        return;
    }
    const replacement = pods.find((pod) => ownerOf(pod)?.uid === spec.ownerUID && pod.spec?.nodeName === spec.targetNode && isReady(pod));
    if (replacement) {
        await deleteIntent(intent.metadata.name);
        completedMoves += 1;
        console.log(`[recovery] replacement ${replacement.metadata.name} Ready on controller-selected ${spec.targetNode}; intent cleared`);
    } else {
        console.log(`[recovery] waiting for Ready replacement on ${spec.targetNode}; extender continues enforcing intent`);
    }
}

function rankForPod(pod, sourceNode, state) {
    const nodeMetrics = new Map(state.nodeMetrics.map((metric) => [metric.metadata?.name, metric.usage || {}]));
    const requestedByNode = new Map();
    for (const placed of state.allPods) {
        if (!placed.spec?.nodeName || placed.metadata?.uid === pod.metadata?.uid || ["Succeeded", "Failed"].includes(placed.status?.phase)) continue;
        const current = requestedByNode.get(placed.spec.nodeName) || { cpuMilli: 0, memoryBytes: 0 };
        const requests = podRequests(placed);
        current.cpuMilli += requests.cpuMilli;
        current.memoryBytes += requests.memoryBytes;
        requestedByNode.set(placed.spec.nodeName, current);
    }
    const candidates = state.nodes.map((node) => {
        const name = node.metadata?.name;
        const alloc = node.status?.allocatable || {};
        const requested = requestedByNode.get(name) || { cpuMilli: 0, memoryBytes: 0 };
        const used = nodeMetrics.get(name) || {};
        const condition = (node.status?.conditions || []).find((item) => item.type === "Ready");
        const latency = extractFreshLatencyMs(node, Date.now(), LATENCY_TTL_MS);
        return {
            node,
            ready: condition?.status === "True" && !(node.spec?.taints || []).some((taint) => ["NoSchedule", "NoExecute"].includes(taint.effect)),
            allocatableCpuMilli: parseCpu(alloc.cpu),
            allocatableMemoryBytes: parseMemory(alloc.memory),
            requestedCpuMilli: requested.cpuMilli,
            requestedMemoryBytes: requested.memoryBytes,
            observedCpuMilli: parseCpu(used.cpu),
            observedMemoryBytes: parseMemory(used.memory),
            latencyMs: latency
        };
    });
    const plan = scoreCandidates(pod, candidates, {
        cpu: Number(process.env.WEIGHT_CPU ?? 0.55),
        memory: Number(process.env.WEIGHT_MEMORY ?? 0.30),
        latency: Number(process.env.WEIGHT_LATENCY ?? 0.15)
    });
    const current = plan.ranked.find((item) => item.node === sourceNode);
    const destinations = plan.ranked.filter((item) => item.node !== sourceNode && (!current || item.score >= current.score + MIN_SCORE_GAIN));
    return { current, destinations, ranked: plan.ranked, candidates };
}

async function applyInPlaceResize(pod, resizePlan) {
    const patchBody = {
        spec: {
            containers: [{
                name: resizePlan.containerName,
                resources: {
                    requests: { cpu: `${resizePlan.toRequestMilli}m` },
                    limits: { cpu: `${resizePlan.toLimitMilli}m` }
                }
            }]
        }
    };
    await core.patchNamespacedPodResize(
        { name: pod.metadata.name, namespace: NAMESPACE, body: patchBody },
        k8s.setHeaderOptions("Content-Type", k8s.PatchStrategy.StrategicMergePatch)
    );
    const updated = unwrap(await core.readNamespacedPodResize({ name: pod.metadata.name, namespace: NAMESPACE }));
    const resizeConds = (updated?.status?.conditions || [])
        .filter((c) => c.type && c.type.startsWith("PodResize"))
        .map((c) => `${c.type}=${c.status}${c.reason ? `(${c.reason})` : ""}`);
    return updated?.status?.resize || (resizeConds.length ? resizeConds.join(",") : "Requested");
}

async function createIntent(pod, owner, destination) {
    const now = new Date();
    const body = {
        apiVersion: `${GROUP}/${VERSION}`,
        kind: "PlacementIntent",
        metadata: { name: intentName(owner.uid), namespace: NAMESPACE, labels: { "smartedge.io/managed": "true" } },
        spec: {
            ownerUID: owner.uid,
            sourcePodUID: pod.metadata.uid,
            sourceNode: pod.spec.nodeName,
            targetNode: destination.node,
            createdAt: now.toISOString(),
            expiresAt: new Date(now.getTime() + INTENT_TTL_MS).toISOString(),
            score: destination.score,
            decisionID: crypto.randomUUID(),
            state: "Planned"
        }
    };
    await custom.createNamespacedCustomObject({ group: GROUP, version: VERSION, namespace: NAMESPACE, plural: PLURAL, body });
    return body;
}

async function cycle() {
    const state = await readState();
    const intents = await listIntents();
    if (intents.length) {
        await recoverIntent(intents[0], state.pods);
        return;
    }
    if (completedMoves >= MAX_MOVES && (!ENABLE_RESIZE || completedResizes >= MAX_RESIZES)) return;
    const byCpu = cpuPercentByPod(state.podMetrics, state.pods);
    const eligible = state.pods.filter((pod) => isReady(pod) && pod.spec?.nodeName && ownerOf(pod)?.uid && byCpu.has(pod.metadata?.name))
        .map((pod) => {
            const node = state.nodes.find((n) => n.metadata?.name === pod.spec.nodeName);
            const sourceLatency = extractFreshLatencyMs(node, Date.now(), LATENCY_TTL_MS) || 0;
            const targetLatency = Number(pod.metadata?.annotations?.["smartedge.io/latency-target-ms"] || 0);
            const latencyExcess = targetLatency > 0 && sourceLatency > targetLatency ? sourceLatency - targetLatency : 0;
            return { pod, cpu: byCpu.get(pod.metadata.name), latencyExcess };
        })
        .sort((a, b) => (b.latencyExcess - a.latencyExcess) || (b.cpu - a.cpu));
    if (!eligible.length) throw new Error(`No Ready controller-owned Pods with live Metrics API data for ${NAMESPACE} (${SELECTOR})`);
    for (const { pod, cpu } of eligible) {
        const uid = pod.metadata.uid;
        const history = forecastHistory.get(uid) || [];
        let predicted;
        if (USE_LSTM_PREDICTOR) {
            let lstm = lstmModels.get(uid);
            if (!lstm) {
                lstm = await createLSTM();
                lstmModels.set(uid, lstm);
            }
            if (history.length > 0) {
                await updatePredictor(lstm, history, cpu);
            }
            history.push(cpu);
            while (history.length > 10) history.shift();
            predicted = await predictLoad(lstm, history);
        } else {
            history.push(cpu);
            while (history.length > 5) history.shift();
            predicted = history.reduce((sum, value) => sum + value, 0) / history.length;
        }
        forecastHistory.set(uid, history);

        let activeCpuThreshold = CPU_THRESHOLD;
        let activePredThreshold = PREDICTED_THRESHOLD;
        if (USE_ADAPTIVE_THRESHOLD) {
            const tracker = thresholdTrackers.get(uid) || { initialized: false, ema: 0, variance: 0, threshold: CPU_THRESHOLD };
            activeCpuThreshold = updateAdaptiveThreshold(tracker, cpu, { minThreshold: CPU_THRESHOLD });
            activePredThreshold = activeCpuThreshold;
            thresholdTrackers.set(uid, tracker);
        }

        const plan = rankForPod(pod, pod.spec.nodeName, state);
        const nowMs = Date.now();
        const sourceCandidate = plan.candidates.find((c) => c.node?.metadata?.name === pod.spec.nodeName);

        const resizePlan = ENABLE_RESIZE && completedResizes < MAX_RESIZES && nowMs - lastResizeMs >= COOLDOWN_MS
            ? computeResizePlan(pod, sourceCandidate, cpu, predicted, {
                resizeCpuThreshold: activeCpuThreshold,
                resizePredictedThreshold: activePredThreshold
            })
            : { shouldResize: false };
        if (resizePlan.shouldResize) {
            const resizeStatus = await applyInPlaceResize(pod, resizePlan);
            completedResizes += 1;
            lastResizeMs = nowMs;
            console.log(`[resize] ${pod.metadata.name} on ${pod.spec.nodeName}: ${resizePlan.fromRequestMilli}m->${resizePlan.toRequestMilli}m status=${resizeStatus}`);
            logDecision({
                action: "RESIZE",
                pod: pod.metadata.name,
                sourceNode: pod.spec.nodeName,
                cpu: Number(cpu.toFixed(2)),
                predicted: Number(predicted.toFixed(2)),
                resizePlan,
                resizeStatus
            });
            return;
        }

        if (completedMoves >= MAX_MOVES) {
            continue;
        }

        const decision = evaluateRescheduleDecision({
            pod,
            sourceNode: pod.spec.nodeName,
            cpuPercent: cpu,
            predictedPercent: predicted,
            ranked: plan.ranked,
            minScoreGain: MIN_SCORE_GAIN,
            persistenceMap,
            persistenceK: PERSISTENCE_K,
            cooldownMs: COOLDOWN_MS,
            nowMs,
            lastMoveMs,
            cpuThreshold: activeCpuThreshold,
            predictedThreshold: activePredThreshold,
            sourceLatencyMs: sourceCandidate?.latencyMs ?? null
        });
        console.log(`[analyze] ${pod.metadata.name} source=${pod.spec.nodeName} cpu=${cpu.toFixed(1)}% forecast=${predicted.toFixed(1)}% decision=${decision.action} (${decision.reason}) candidates=${JSON.stringify(plan.ranked)}`);
        if (decision.action !== "MIGRATE" || !decision.destination) {
            logDecision({
                action: "HOLD",
                reason: decision.reason,
                pod: pod.metadata.name,
                sourceNode: pod.spec.nodeName,
                cpu: Number(cpu.toFixed(2)),
                predicted: Number(predicted.toFixed(2)),
                ranked: plan.ranked
            });
            continue;
        }
        const destination = decision.destination;
        const owner = ownerOf(pod);
        await createIntent(pod, owner, destination);
        lastMoveMs = nowMs;
        logDecision({
            action: "MIGRATE",
            reason: decision.reason,
            pod: pod.metadata.name,
            sourceNode: pod.spec.nodeName,
            targetNode: destination.node,
            scoreGain: decision.scoreGain,
            cpu: Number(cpu.toFixed(2)),
            predicted: Number(predicted.toFixed(2)),
            ranked: plan.ranked
        });
        try {
            await core.createNamespacedPodEviction({
                namespace: NAMESPACE,
                name: pod.metadata.name,
                body: { apiVersion: "policy/v1", kind: "Eviction", metadata: { name: pod.metadata.name, namespace: NAMESPACE } }
            });
            console.log(`[plan] evicted one Pod ${pod.metadata.name}; replacement constrained to ${destination.node} (score=${destination.score})`);
        } catch (error) {
            const status = error.statusCode || error.response?.statusCode;
            if (status === 429) {
                await deleteIntent(intentName(owner.uid));
                console.warn(`[plan] PDB rejected eviction; removed intent and left ${pod.metadata.name} running`);
                return;
            }
            // Keep the intent durable: next cycle retries this same source Pod.
            throw error;
        }
        return;
    }
    console.log("[analyze] no Pod met the load threshold with a feasible better destination");
}

async function main() {
    console.log(`[controller] namespace=${NAMESPACE} selector=${SELECTOR} maxMoves=${MAX_MOVES} metrics=kubernetes-metrics-api battery=not-used`);
    while (true) {
        try { await cycle(); }
        catch (error) { console.error(`[controller] cycle error: ${error.stack || error.message}`); }
        if (completedMoves >= MAX_MOVES && (!ENABLE_RESIZE || completedResizes >= MAX_RESIZES)) break;
        await sleep(TICK_MS);
    }
    console.log(`[controller] stopped completedMoves=${completedMoves}`);
}

main().catch((error) => { console.error(`[controller] fatal: ${error.stack || error.message}`); process.exitCode = 1; });
