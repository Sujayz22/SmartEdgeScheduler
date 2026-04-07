const fs = require("fs");
const axios = require("axios");
const { random } = require("./rng");

const NODE_METRICS_PATH = process.env.NODE_METRICS_PATH || "/tmp/edge-metrics/node-status.txt";
const PROMETHEUS_URL =
    process.env.PROMETHEUS_URL || "http://localhost:9090/api/v1/query";
const PROMETHEUS_CPU_QUERY =
    process.env.PROMETHEUS_CPU_QUERY ||
    'sum(rate(container_cpu_usage_seconds_total[1m])) by (pod)';
const USE_PROMETHEUS = process.env.USE_PROMETHEUS === "true";
const REACTIVE_SIMULATOR = process.env.REACTIVE_SIMULATOR !== "false";
const DEFAULT_NODE_METRICS = Object.freeze({ battery: 100, temp: 30 });
const SIMULATED_PODS = ["edge-api", "edge-worker", "edge-cache"];
let simulationStep = 0;

// --- Reactive simulator state ---
let loadModifier = 0;
let loadModifierDecay = 0;
let migrationSpikeTicks = 0;
let simulatedBattery = 100;
let simulatedTemp = 30;
const AMBIENT_TEMP = 25;

function parseMetric(data, name, fallback) {
    const match = data.match(new RegExp(`${name}=(\\d+)`));
    return match ? Number.parseInt(match[1], 10) : fallback;
}

function getNodeMetrics() {
    if (REACTIVE_SIMULATOR) {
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
        loadModifier = -15;
        loadModifierDecay = 4;
        simulatedBattery = Math.max(0, simulatedBattery - 2);
    } else if (actionIndex === 2) {
        // MIGRATE: large CPU reduction after spike, larger battery cost
        migrationSpikeTicks = 1;
        loadModifier = -25;
        loadModifierDecay = 6;
        simulatedBattery = Math.max(0, simulatedBattery - 5);
        simulatedTemp = Math.min(100, simulatedTemp + 5);
    }
}

function tickReactiveState(avgCpu) {
    if (!REACTIVE_SIMULATOR) {
        return;
    }

    // Decay load modifier
    if (loadModifierDecay > 0) {
        loadModifierDecay -= 1;
        if (loadModifierDecay === 0) {
            loadModifier = 0;
        }
    }

    // Decay migration spike
    if (migrationSpikeTicks > 0) {
        migrationSpikeTicks -= 1;
    }

    // Battery: drains proportional to CPU load, recharges slowly when low load
    const drainRate = avgCpu / 500;
    const rechargeRate = avgCpu < 40 ? 0.3 : 0;
    simulatedBattery = Math.max(0, Math.min(100, simulatedBattery - drainRate + rechargeRate));

    // Temperature: rises with high CPU, cools toward ambient
    const heatGain = (avgCpu - 50) * 0.08;
    const cooling = (simulatedTemp - AMBIENT_TEMP) * 0.05;
    simulatedTemp = Math.max(AMBIENT_TEMP, Math.min(100, simulatedTemp + heatGain - cooling));
}

function createSimulatedCPUUsage() {
    const base = 45 + random() * 25;
    simulationStep += 1;

    let modifier = 0;
    if (REACTIVE_SIMULATOR) {
        modifier = loadModifier;
        if (migrationSpikeTicks > 0) {
            modifier = 15;
        }
    }

    const pods = SIMULATED_PODS.map((pod, index) => {
        const drift = Math.sin(simulationStep / 3 + index) * 12;
        const spike = random() > 0.9 ? 20 : 0;
        const cpu = Math.max(5, Math.min(98, base + drift + spike + index * 3 + modifier));

        return {
            pod,
            cpu: Number(cpu.toFixed(2))
        };
    });

    // Tick reactive state with the average CPU just produced
    if (REACTIVE_SIMULATOR) {
        const avgCpu = pods.reduce((sum, p) => sum + p.cpu, 0) / pods.length;
        tickReactiveState(avgCpu);
    }

    return pods;
}

async function getCPUUsage() {
    if (!USE_PROMETHEUS) {
        return createSimulatedCPUUsage();
    }

    try {
        const response = await axios.get(PROMETHEUS_URL, {
            params: { query: PROMETHEUS_CPU_QUERY },
            timeout: 3000
        });

        const results = response?.data?.data?.result;
        if (!Array.isArray(results) || results.length === 0) {
            return createSimulatedCPUUsage();
        }

        return results
            .map((item, index) => ({
                pod: item?.metric?.pod || `prom-pod-${index + 1}`,
                cpu: Number((Number.parseFloat(item?.value?.[1]) * 100).toFixed(2))
            }))
            .filter((item) => Number.isFinite(item.cpu));
    } catch (error) {
        console.warn(`[metrics] Falling back to simulated CPU data: ${error.message}`);
        return createSimulatedCPUUsage();
    }
}

module.exports = {
    getCPUUsage,
    getNodeMetrics,
    applyActionEffect
};

