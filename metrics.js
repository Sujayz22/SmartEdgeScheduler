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
const DEFAULT_NODE_METRICS = Object.freeze({ battery: 100, temp: 30 });
const SIMULATED_PODS = ["edge-api", "edge-worker", "edge-cache"];
let simulationStep = 0;

function parseMetric(data, name, fallback) {
    const match = data.match(new RegExp(`${name}=(\\d+)`));
    return match ? Number.parseInt(match[1], 10) : fallback;
}

function getNodeMetrics() {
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

function createSimulatedCPUUsage() {
    const base = 45 + random() * 25;
    simulationStep += 1;

    return SIMULATED_PODS.map((pod, index) => {
        const drift = Math.sin(simulationStep / 3 + index) * 12;
        const spike = random() > 0.9 ? 20 : 0;
        const cpu = Math.max(5, Math.min(98, base + drift + spike + index * 3));

        return {
            pod,
            cpu: Number(cpu.toFixed(2))
        };
    });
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
    getNodeMetrics
};
