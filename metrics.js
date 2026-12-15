const fs = require("fs");
const axios = require("axios");
const k8s = require("@kubernetes/client-node");
const { createRandomStream, seed } = require("./rng");
const { loadKubeConfig } = require("./kube-config");

const NODE_METRICS_PATH = process.env.NODE_METRICS_PATH || "/tmp/edge-metrics/node-status.txt";
const PROMETHEUS_URL =
    process.env.PROMETHEUS_URL || "http://localhost:9090/api/v1/query";
const PROMETHEUS_CPU_QUERY =
    process.env.PROMETHEUS_CPU_QUERY ||
    'sum(rate(container_cpu_usage_seconds_total[1m])) by (pod)';
const USE_PROMETHEUS = process.env.USE_PROMETHEUS === "true";
const USE_KUBERNETES_METRICS = process.env.USE_KUBERNETES_METRICS === "true";
const REACTIVE_SIMULATOR = process.env.REACTIVE_SIMULATOR === "true";
const CLUSTER_VALIDATION_NAMESPACE = process.env.CLUSTER_VALIDATION_NAMESPACE;
const CLUSTER_VALIDATION_SELECTOR = process.env.CLUSTER_VALIDATION_SELECTOR;
const SIMULATE_NODE_METRICS = process.env.SIMULATE_NODE_METRICS === "true" ||
    (process.env.SIMULATE_NODE_METRICS !== "false" && (REACTIVE_SIMULATOR || !fs.existsSync(NODE_METRICS_PATH)));
const SIMULATOR_WORKLOAD_PROFILE = process.env.SIMULATOR_WORKLOAD_PROFILE || "normal";
const SIM_ACTION_EFFECT_SCALE = Number(process.env.SIM_ACTION_EFFECT_SCALE || 1);
const SIM_ACTION_DURATION_SCALE = Number(process.env.SIM_ACTION_DURATION_SCALE || 1);
const SIM_ACTION_COST_SCALE = Number(process.env.SIM_ACTION_COST_SCALE || 1);
const SIM_BATTERY_DRAIN_SCALE = Number(process.env.SIM_BATTERY_DRAIN_SCALE || 1);
const SIM_BATTERY_IDLE_DRAIN = Number(process.env.SIM_BATTERY_IDLE_DRAIN ?? 0.05);
const SIM_TEMPERATURE_GAIN_SCALE = Number(process.env.SIM_TEMPERATURE_GAIN_SCALE || 1);
const SIMULATOR_TRACE_PATH = process.env.SIMULATOR_TRACE_PATH || "";
const EXOGENOUS_TRACE_OUTPUT = process.env.EXOGENOUS_TRACE_OUTPUT || "";
const DEFAULT_NODE_METRICS = Object.freeze({ battery: 100, temp: 30 });
const SIMULATED_PODS = ["edge-api", "edge-worker", "edge-cache"];
// Keep exogenous workload innovations independent from policy exploration and
// model training so variants with the same seed receive matched load shocks.
const workloadRandom = createRandomStream((seed + 0x51ed270b) >>> 0);
let simulationStep = 0;

if (USE_PROMETHEUS && USE_KUBERNETES_METRICS) {
    throw new Error("Set only one of USE_PROMETHEUS or USE_KUBERNETES_METRICS.");
}
if (USE_KUBERNETES_METRICS && REACTIVE_SIMULATOR) {
    throw new Error("Kubernetes Metrics API input cannot be combined with REACTIVE_SIMULATOR.");
}
if (USE_KUBERNETES_METRICS && (!CLUSTER_VALIDATION_NAMESPACE || !CLUSTER_VALIDATION_SELECTOR)) {
    throw new Error("Kubernetes Metrics API input requires CLUSTER_VALIDATION_NAMESPACE and CLUSTER_VALIDATION_SELECTOR.");
}
const kubernetesMetricsApi = USE_KUBERNETES_METRICS
    ? (() => {
        const kubeConfig = loadKubeConfig("kubernetes-metrics");
        if (!kubeConfig) throw new Error("Kubernetes Metrics API is enabled but kubeconfig is unavailable.");
        return kubeConfig.makeApiClient(k8s.CustomObjectsApi);
    })()
    : null;

// --- Reactive simulator state ---
let loadModifier = 0;
let loadModifierDecay = 0;
let migrationSpikeTicks = 0;
let simulatedBattery = 100;
let simulatedTemp = 30;
const AMBIENT_TEMP = 25;

for (const [name, value] of Object.entries({
    SIM_ACTION_EFFECT_SCALE,
    SIM_ACTION_DURATION_SCALE,
    SIM_ACTION_COST_SCALE,
    SIM_BATTERY_DRAIN_SCALE,
    SIM_BATTERY_IDLE_DRAIN,
    SIM_TEMPERATURE_GAIN_SCALE
})) {
    if (!Number.isFinite(value) || value < 0 || (name === "SIM_ACTION_DURATION_SCALE" && value === 0)) {
        throw new Error(`${name} must be a finite non-negative number${name === "SIM_ACTION_DURATION_SCALE" ? " greater than zero" : ""}.`);
    }
}
if (SIMULATOR_TRACE_PATH && (process.env.REACTIVE_SIMULATOR !== "true" || process.env.USE_PROMETHEUS === "true")) {
    throw new Error("Exogenous trace replay requires REACTIVE_SIMULATOR=true and USE_PROMETHEUS=false.");
}

function loadExogenousTrace(filePath) {
    if (!filePath) return null;
    const lines = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/);
    const expectedHeader = ["tick", "profile", ...SIMULATED_PODS].join(",");
    if (lines[0] !== expectedHeader) throw new Error(`Unexpected exogenous trace header in ${filePath}.`);
    return lines.slice(1).map((line, index) => {
        const fields = line.split(",");
        if (fields.length !== 2 + SIMULATED_PODS.length || Number(fields[0]) !== index + 1) {
            throw new Error(`Malformed or non-contiguous exogenous trace row ${index + 2}.`);
        }
        if (fields[1] !== SIMULATOR_WORKLOAD_PROFILE) throw new Error(`Trace profile ${fields[1]} does not match SIMULATOR_WORKLOAD_PROFILE=${SIMULATOR_WORKLOAD_PROFILE}.`);
        const values = fields.slice(2).map(Number);
        if (!values.every(Number.isFinite)) throw new Error(`Non-numeric exogenous workload at trace row ${index + 2}.`);
        return values;
    });
}

const replayWorkload = loadExogenousTrace(SIMULATOR_TRACE_PATH);
if (SIMULATOR_TRACE_PATH && EXOGENOUS_TRACE_OUTPUT) throw new Error("Set only one of SIMULATOR_TRACE_PATH or EXOGENOUS_TRACE_OUTPUT.");
if (EXOGENOUS_TRACE_OUTPUT) {
    fs.mkdirSync(require("path").dirname(EXOGENOUS_TRACE_OUTPUT), { recursive: true });
    fs.writeFileSync(EXOGENOUS_TRACE_OUTPUT, ["tick", "profile", ...SIMULATED_PODS].join(",") + "\n");
}

function recordExogenousWorkload(tick, values) {
    if (!EXOGENOUS_TRACE_OUTPUT) return;
    fs.appendFileSync(EXOGENOUS_TRACE_OUTPUT, [tick, SIMULATOR_WORKLOAD_PROFILE, ...values.map((value) => Number(value.toFixed(6)))].join(",") + "\n");
}

function parseMetric(data, name, fallback) {
    const match = data.match(new RegExp(`${name}=(\\d+)`));
    return match ? Number.parseInt(match[1], 10) : fallback;
}

function getNodeMetrics() {
    if (SIMULATE_NODE_METRICS) {
        return {
            battery: Number(simulatedBattery.toFixed(1)),
            temp: Number(simulatedTemp.toFixed(1))
        };
    }

    try {
        const data = fs.readFileSync(NODE_METRICS_PATH, "utf8");

        return {
            battery: parseMetric(data, "battery", DEFAULT_NODE_METRICS.battery),
            temp: parseMetric(data, "temp", DEFAULT_NODE_METRICS.temp)
        };
    } catch (error) {
        return { ...DEFAULT_NODE_METRICS };
    }
}

function applyActionEffect(actionIndex) {
    if (!REACTIVE_SIMULATOR) {
        return;
    }

    if (actionIndex === 1) {
        // RESIZE: moderate CPU reduction, small battery cost
        loadModifier = -15 * SIM_ACTION_EFFECT_SCALE;
        loadModifierDecay = Math.max(1, Math.round(4 * SIM_ACTION_DURATION_SCALE));
        simulatedBattery = Math.max(0, simulatedBattery - 2 * SIM_ACTION_COST_SCALE);
    } else if (actionIndex === 2) {
        // MIGRATE: large CPU reduction after spike, larger battery cost
        migrationSpikeTicks = 1;
        loadModifier = -25 * SIM_ACTION_EFFECT_SCALE;
        loadModifierDecay = Math.max(1, Math.round(6 * SIM_ACTION_DURATION_SCALE));
        simulatedBattery = Math.max(0, simulatedBattery - 5 * SIM_ACTION_COST_SCALE);
        simulatedTemp = Math.min(100, simulatedTemp + 5 * SIM_ACTION_COST_SCALE);
    }
}

function tickNodeMetrics(avgCpu) {
    if (!SIMULATE_NODE_METRICS) {
        return;
    }

    if (REACTIVE_SIMULATOR) {
        // Decay simulated action effects only in the reactive workload model.
        if (loadModifierDecay > 0) {
            loadModifierDecay -= 1;
            if (loadModifierDecay === 0) {
                loadModifier = 0;
            }
        }

        if (migrationSpikeTicks > 0) {
            migrationSpikeTicks -= 1;
        }
    }

    // Preserve the reactive study's existing model. In cluster mode, modeled
    // battery telemetry includes idle draw and does not recharge spontaneously.
    const idleDrain = REACTIVE_SIMULATOR ? 0 : SIM_BATTERY_IDLE_DRAIN;
    const drainRate = idleDrain + (avgCpu / 500) * SIM_BATTERY_DRAIN_SCALE;
    const rechargeRate = REACTIVE_SIMULATOR && avgCpu < 40 ? 0.3 : 0;
    simulatedBattery = Math.max(0, Math.min(100, simulatedBattery - drainRate + rechargeRate));

    // Temperature: rises with high CPU, cools toward ambient
    const heatGain = (avgCpu - 50) * 0.08 * SIM_TEMPERATURE_GAIN_SCALE;
    const cooling = (simulatedTemp - AMBIENT_TEMP) * 0.05;
    simulatedTemp = Math.max(AMBIENT_TEMP, Math.min(100, simulatedTemp + heatGain - cooling));
}

function createSimulatedCPUUsage() {
    simulationStep += 1;
    if (replayWorkload && simulationStep > replayWorkload.length) {
        throw new Error(`Simulator requested tick ${simulationStep}, but trace contains only ${replayWorkload.length} ticks.`);
    }
    const isMigrationStress = SIMULATOR_WORKLOAD_PROFILE === "migration_stress";
    const stressPhase = simulationStep % 18;
    const migrationStressWindow = isMigrationStress && stressPhase >= 8 && stressPhase <= 12;
    const base = replayWorkload ? null : migrationStressWindow ? 88 + workloadRandom() * 7 : 45 + workloadRandom() * 25;

    let modifier = 0;
    if (REACTIVE_SIMULATOR) {
        modifier = loadModifier;
        if (migrationSpikeTicks > 0) {
            modifier = 15;
        }
    }

    const exogenousValues = replayWorkload ? replayWorkload[simulationStep - 1] : SIMULATED_PODS.map((pod, index) => {
        const drift = Math.sin(simulationStep / 3 + index) * (migrationStressWindow ? 3 : 12);
        const spike = migrationStressWindow ? 0 : workloadRandom() > 0.9 ? 20 : 0;
        return base + drift + spike + index * 3;
    });
    recordExogenousWorkload(simulationStep, exogenousValues);
    const pods = SIMULATED_PODS.map((pod, index) => {
        const cpu = Math.max(5, Math.min(98, exogenousValues[index] + modifier));

        return {
            pod,
            cpu: Number(cpu.toFixed(2))
        };
    });

    // Tick reactive state with the average CPU just produced
    if (REACTIVE_SIMULATOR) {
        const avgCpu = pods.reduce((sum, p) => sum + p.cpu, 0) / pods.length;
        tickNodeMetrics(avgCpu);
    }

    return pods;
}

async function getCPUUsage() {
    if (USE_KUBERNETES_METRICS) {
        return getKubernetesPodCpuUsage();
    }

    if (!USE_PROMETHEUS) {
        return advanceModeledNodeMetrics(createSimulatedCPUUsage());
    }

    try {
        const response = await axios.get(PROMETHEUS_URL, {
            params: { query: PROMETHEUS_CPU_QUERY },
            timeout: 3000
        });

        const results = response?.data?.data?.result;
        if (!Array.isArray(results) || results.length === 0) {
            return advanceModeledNodeMetrics(createSimulatedCPUUsage());
        }

        return advanceModeledNodeMetrics(results
            .map((item, index) => ({
                pod: item?.metric?.pod || `prom-pod-${index + 1}`,
                cpu: Number((Number.parseFloat(item?.value?.[1]) * 100).toFixed(2))
            }))
            .filter((item) => Number.isFinite(item.cpu)));
    } catch (error) {
        console.warn(`[metrics] Falling back to simulated CPU data: ${error.message}`);
        return advanceModeledNodeMetrics(createSimulatedCPUUsage());
    }
}

function cpuQuantityToCores(quantity) {
    const value = String(quantity || "0").trim();
    const suffix = value.slice(-1);
    const number = Number(suffix === "n" || suffix === "u" || suffix === "m" ? value.slice(0, -1) : value);
    if (!Number.isFinite(number) || number < 0) {
        throw new Error(`Invalid CPU quantity from Kubernetes Metrics API: ${value}`);
    }
    if (suffix === "n") return number / 1_000_000_000;
    if (suffix === "u") return number / 1_000_000;
    if (suffix === "m") return number / 1_000;
    return number;
}

async function getKubernetesPodCpuUsage() {
    const response = await kubernetesMetricsApi.listNamespacedCustomObject({
        group: "metrics.k8s.io",
        version: "v1beta1",
        namespace: CLUSTER_VALIDATION_NAMESPACE,
        plural: "pods",
        labelSelector: CLUSTER_VALIDATION_SELECTOR
    });
    const items = response?.body?.items || response?.items;
    if (!Array.isArray(items) || items.length === 0) {
        throw new Error(`Kubernetes Metrics API returned no Pods for ${CLUSTER_VALIDATION_NAMESPACE} (${CLUSTER_VALIDATION_SELECTOR}).`);
    }

    const cpuData = items.map((podMetric) => {
        const containers = Array.isArray(podMetric?.containers) ? podMetric.containers : [];
        const cores = containers.reduce((sum, container) => sum + cpuQuantityToCores(container?.usage?.cpu), 0);
        return {
            pod: podMetric?.metadata?.name,
            cpu: Number((cores * 100).toFixed(2))
        };
    }).filter((item) => item.pod);

    return advanceModeledNodeMetrics(cpuData);
}

function advanceModeledNodeMetrics(cpuData) {
    if (!REACTIVE_SIMULATOR && SIMULATE_NODE_METRICS) {
        const avgCpu = cpuData.length
            ? cpuData.reduce((sum, item) => sum + item.cpu, 0) / cpuData.length
            : 50;
        tickNodeMetrics(avgCpu);
    }
    return cpuData;
}

module.exports = {
    getCPUUsage,
    getNodeMetrics,
    getNodeMetricsMode: () => SIMULATE_NODE_METRICS ? "simulated" : "sensor-file",
    getCPUMetricsMode: () => USE_KUBERNETES_METRICS ? "kubernetes-metrics-api" : USE_PROMETHEUS ? "prometheus" : "simulator",
    applyActionEffect,
    getSimulatorProfile: () => SIMULATOR_WORKLOAD_PROFILE,
    getSimulatorAssumptions: () => ({
        actionEffectScale: SIM_ACTION_EFFECT_SCALE,
        actionDurationScale: SIM_ACTION_DURATION_SCALE,
        actionCostScale: SIM_ACTION_COST_SCALE,
        batteryDrainScale: SIM_BATTERY_DRAIN_SCALE,
        batteryIdleDrain: SIM_BATTERY_IDLE_DRAIN,
        simulatedNodeMetrics: SIMULATE_NODE_METRICS,
        temperatureGainScale: SIM_TEMPERATURE_GAIN_SCALE
    })
};
