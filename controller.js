const { createLSTM, predictLoad, updatePredictor } = require("./lstm");
const { createDQN, chooseAction, getReward, resetPolicyState, trainStep } = require("./dqn");
const { getCPUUsage, getNodeMetrics, getNodeMetricsMode, applyActionEffect } = require("./metrics");
const { cordonNode, evictPods, resizePod } = require("./actions");
const { logData } = require("./logger");
const { loadKubeConfig } = require("./kube-config");
const { seed } = require("./rng");

const TICK_INTERVAL_MS = Number(process.env.TICK_INTERVAL_MS || 5000);
const HISTORY_WINDOW = Number(process.env.HISTORY_WINDOW || 10);
const MAX_TICKS = Math.max(0, Number(process.env.MAX_TICKS || 0));
const DEFAULT_NODE_NAME = process.env.DEFAULT_NODE_NAME || "k3d-edge-sandbox-agent-1";
const LOW_BATTERY_THRESHOLD = Number(process.env.LOW_BATTERY_THRESHOLD || 20);
const HIGH_TEMP_THRESHOLD = Number(process.env.HIGH_TEMP_THRESHOLD || 75);
const FORCE_ORACLE_PREDICTOR = process.env.FORCE_ORACLE_PREDICTOR === "true";
const ACTION_CONDITIONED_PREDICTOR = process.env.ACTION_CONDITIONED_PREDICTOR === "true";
const REACTIVE_SIMULATOR = process.env.REACTIVE_SIMULATOR === "true";
const CLUSTER_VALIDATION_NAMESPACE = process.env.CLUSTER_VALIDATION_NAMESPACE;
const CLUSTER_VALIDATION_SELECTOR = process.env.CLUSTER_VALIDATION_SELECTOR;
const ACTION_LABELS = ["IGNORE", "RESIZE", "MIGRATE"];

const cpuHistory = Array(HISTORY_WINDOW).fill(50);
const actionHistory = Array(HISTORY_WINDOW).fill(0);

function createCoreApi() {
    const kc = loadKubeConfig("controller");
    if (!kc) {
        return null;
    }

    return kc.makeApiClient(require("@kubernetes/client-node").CoreV1Api);
}

// Simulation runs must stay isolated from Kubernetes and use the generated
// Pod set returned by the simulator rather than querying a user's cluster.
const coreApi = REACTIVE_SIMULATOR ? null : createCoreApi();

async function listTargetPods(cpuData) {
    if (coreApi) {
        if (!CLUSTER_VALIDATION_NAMESPACE || !CLUSTER_VALIDATION_SELECTOR) {
            console.warn("[controller] Cluster target scope is missing; no Pods will be targeted.");
            return [];
        }

        try {
            const response = await coreApi.listNamespacedPod({
                namespace: CLUSTER_VALIDATION_NAMESPACE,
                labelSelector: CLUSTER_VALIDATION_SELECTOR
            });
            const pods = response?.body?.items || response?.items || [];

            return pods
                .filter((pod) => pod?.metadata?.name && pod?.metadata?.namespace)
                .map((pod) => ({
                    name: pod.metadata.name,
                    namespace: pod.metadata.namespace
                }));
        } catch (error) {
            console.warn(`[controller] Failed to list cluster pods: ${error.message}`);
            return [];
        }
    }

    return cpuData.map((entry) => ({
        name: entry.pod,
        namespace: "default"
    }));
}

async function executeAction(action, pods) {
    if (action === 0) {
        return;
    }

    for (const pod of pods) {
        try {
            if (action === 1) {
                await resizePod(pod.name, pod.namespace);
            } else if (action === 2) {
                await evictPods(pod.namespace, pod.name);
            }
        } catch (error) {
            console.warn(
                `[controller] Action ${ACTION_LABELS[action]} failed for ${pod.namespace}/${pod.name}: ${error.message}`
            );
        }
    }
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
    const lstm = await createLSTM();
    const dqn = createDQN();
    resetPolicyState();

    let previousState = null;
    let previousAction = null;

    console.log(
        `[controller] Smart edge scheduler started (seed=${seed}, maxTicks=${MAX_TICKS || "unbounded"})`
    );

    let tick = 0;
    let previousActionLabel = "NONE";
    let lastInterventionTick = null;
    let recentInterventionLabel = "NONE";
    while (MAX_TICKS === 0 || tick < MAX_TICKS) {
        tick += 1;

        try {
            console.log(`---- Scheduler Tick ${tick} ----`);

            const historyBeforeObservation = [...cpuHistory];
            const actionHistoryBeforeObservation = [...actionHistory];
            const cpuData = await getCPUUsage();
            const avgCPU = cpuData.length
                ? cpuData.reduce((sum, item) => sum + item.cpu, 0) / cpuData.length
                : 50;

            await updatePredictor(lstm, historyBeforeObservation, avgCPU, actionHistoryBeforeObservation);
            cpuHistory.push(Number(avgCPU.toFixed(2)));
            cpuHistory.shift();

            const preDecisionActionHistory = actionHistory.slice(1).concat([0]);
            const predicted = FORCE_ORACLE_PREDICTOR
                ? Number(avgCPU.toFixed(2))
                : await predictLoad(lstm, cpuHistory, preDecisionActionHistory);
            const nodeMetrics = getNodeMetrics();
            const state = [avgCPU, predicted, nodeMetrics.battery, nodeMetrics.temp];
            const action = chooseAction(dqn, state, tick);
            actionHistory.push(action);
            actionHistory.shift();
            const postDecisionPredicted = ACTION_CONDITIONED_PREDICTOR && !FORCE_ORACLE_PREDICTOR
                ? await predictLoad(lstm, cpuHistory, actionHistory)
                : undefined;
            const actionLabel = ACTION_LABELS[action] || "UNKNOWN";
            const ticksSinceIntervention =
                lastInterventionTick === null ? null : tick - lastInterventionTick;

            const summarizedState = {
                avgCPU: Number(avgCPU.toFixed(2)),
                predicted,
                battery: nodeMetrics.battery,
                temp: nodeMetrics.temp,
                action,
                actionLabel,
                previousActionLabel,
                recentInterventionLabel,
                ticksSinceIntervention
            };

            console.log("[controller] State", summarizedState);

            const pods = await listTargetPods(cpuData);
            console.log(`[controller] Scoped target Pods: ${pods.length}`);
            await executeAction(action, pods);
            applyActionEffect(action);

            if (getNodeMetricsMode() !== "simulated" &&
                (nodeMetrics.battery < LOW_BATTERY_THRESHOLD || nodeMetrics.temp > HIGH_TEMP_THRESHOLD)) {
                console.log(`[controller] Protective cordon triggered for ${DEFAULT_NODE_NAME}`);
                await cordonNode(DEFAULT_NODE_NAME);
            }

            if (previousState !== null && previousAction !== null) {
                const reward = getReward({
                    cpu: avgCPU,
                    predicted,
                    battery: nodeMetrics.battery,
                    temp: nodeMetrics.temp,
                    action: previousAction
                });

                await trainStep(dqn, previousState, previousAction, reward, state);
                console.log(`[controller] Training reward: ${reward}`);
            }

            logData({
                cpu: Number(avgCPU.toFixed(2)),
                predicted,
                postDecisionPredicted,
                battery: nodeMetrics.battery,
                temp: nodeMetrics.temp,
                action,
                actionLabel,
                previousActionLabel,
                recentInterventionLabel,
                ticksSinceIntervention
            });

            if (action !== 0) {
                lastInterventionTick = tick;
                recentInterventionLabel = actionLabel;
            }
            previousActionLabel = actionLabel;
            previousState = state;
            previousAction = action;
        } catch (error) {
            console.error(`[controller] Tick failed: ${error.stack || error.message}`);
        }

        if (MAX_TICKS !== 0 && tick >= MAX_TICKS) {
            break;
        }

        await sleep(TICK_INTERVAL_MS);
    }

    console.log(`[controller] Scheduler stopped after ${tick} tick(s)`);
}

main().catch((error) => {
    console.error(`[controller] Fatal startup error: ${error.stack || error.message}`);
    process.exitCode = 1;
});
