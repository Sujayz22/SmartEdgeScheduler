const fs = require("fs");
const path = require("path");

function parseCsvLine(line) {
    const fields = [];
    let field = "";
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
        const char = line[i];
        if (char === '"') {
            if (quoted && line[i + 1] === '"') {
                field += '"';
                i += 1;
            } else quoted = !quoted;
        } else if (char === "," && !quoted) {
            fields.push(field);
            field = "";
        } else field += char;
    }
    fields.push(field);
    return fields;
}

function percentile(values, quantile) {
    const sorted = values.slice().sort((a, b) => a - b);
    if (!sorted.length) return null;
    return sorted[Math.max(0, Math.ceil(quantile * sorted.length) - 1)];
}

function timestampNumber(value) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function summarizeTrace(traceId, frames, cpuThreshold, memoryThreshold) {
    const cpuSamples = [];
    const memorySamples = [];
    const frameImbalance = [];
    let cpuHotNodeTicks = 0;
    let memoryHotNodeTicks = 0;
    let anyHotFrames = 0;
    let minNodes = Infinity;
    let maxNodes = 0;
    let duplicateRows = 0;

    for (const frame of frames) {
        const byNode = new Map();
        for (const sample of frame.samples) {
            const previous = byNode.get(sample.node);
            if (previous) {
                previous.cpu.push(sample.cpu);
                previous.memory.push(sample.memory);
                duplicateRows += 1;
            } else {
                byNode.set(sample.node, { cpu: [sample.cpu], memory: [sample.memory] });
            }
        }
        const cpu = [];
        const memory = [];
        for (const values of byNode.values()) {
            cpu.push(mean(values.cpu));
            memory.push(mean(values.memory));
        }
        minNodes = Math.min(minNodes, cpu.length);
        maxNodes = Math.max(maxNodes, cpu.length);
        const cpuMean = mean(cpu);
        const memoryMean = mean(memory);
        const cpuSd = Math.sqrt(mean(cpu.map((value) => (value - cpuMean) ** 2)));
        cpuSamples.push(...cpu);
        memorySamples.push(...memory);
        frameImbalance.push(cpuSd);
        const cpuHot = cpu.filter((value) => value >= cpuThreshold).length;
        const memoryHot = memory.filter((value) => value >= memoryThreshold).length;
        cpuHotNodeTicks += cpuHot;
        memoryHotNodeTicks += memoryHot;
        if (cpuHot || memoryHot) anyHotFrames += 1;
    }

    const timestamps = frames.map((frame) => timestampNumber(frame.timestamp)).filter(Number.isFinite);
    const gaps = timestamps.slice(1).map((value, index) => value - timestamps[index]).filter((gap) => gap > 0);
    return {
        traceId,
        timeFrames: frames.length,
        minNodesPerFrame: Number.isFinite(minNodes) ? minNodes : 0,
        maxNodesPerFrame: maxNodes,
        duplicateNodeTimestampRowsAveraged: duplicateRows,
        meanNodeCpuPct: Number(mean(cpuSamples).toFixed(4)),
        p95NodeCpuPct: Number(percentile(cpuSamples, 0.95).toFixed(4)),
        maxNodeCpuPct: Number(Math.max(...cpuSamples).toFixed(4)),
        meanNodeMemoryPct: Number(mean(memorySamples).toFixed(4)),
        p95NodeMemoryPct: Number(percentile(memorySamples, 0.95).toFixed(4)),
        maxNodeMemoryPct: Number(Math.max(...memorySamples).toFixed(4)),
        meanPerFrameCpuImbalanceSdPct: Number(mean(frameImbalance).toFixed(4)),
        cpuOverloadNodeTicks: cpuHotNodeTicks,
        memoryOverloadNodeTicks: memoryHotNodeTicks,
        framesWithAnyOverload: anyHotFrames,
        cpuThresholdPct: cpuThreshold,
        memoryThresholdPct: memoryThreshold,
        samplingGapMedian: gaps.length ? percentile(gaps, 0.5) : null,
        samplingGapP95: gaps.length ? percentile(gaps, 0.95) : null,
        samplingGapUnit: timestamps.length && Date.parse(frames[0].timestamp) ? "milliseconds for date timestamps" : "source timestamp units"
    };
}

function csvCell(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function main() {
    const input = process.env.TRACE_INPUT_CSV;
    const label = process.env.TRACE_EXPERIMENT_LABEL || "multinode-trace";
    if (!input) throw new Error("Set TRACE_INPUT_CSV to the normalized CSV from normalize-multinode-trace.js.");
    const inputPath = path.resolve(input);
    const outputDir = path.resolve(process.env.TRACE_OUTPUT_DIR || path.join("artifacts", "trace-experiments", label));
    const lines = fs.readFileSync(inputPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) throw new Error("Normalized CSV has no data rows.");
    const headers = parseCsvLine(lines[0]);
    const required = ["trace_id", "timestamp", "node", "cpu_pct", "memory_pct"];
    const column = Object.fromEntries(required.map((key) => {
        const index = headers.indexOf(key);
        if (index < 0) throw new Error(`Normalized input is missing required column: ${key}`);
        return [key, index];
    }));
    const groups = new Map();
    for (let i = 1; i < lines.length; i += 1) {
        const values = parseCsvLine(lines[i]);
        const traceId = values[column.trace_id];
        const timestamp = values[column.timestamp];
        const node = values[column.node];
        const cpu = Number(values[column.cpu_pct]);
        const memory = Number(values[column.memory_pct]);
        if (!traceId || !timestamp || !node || !Number.isFinite(cpu) || !Number.isFinite(memory)) {
            throw new Error(`Invalid normalized row ${i + 1}`);
        }
        if (cpu < 0 || cpu > 100 || memory < 0 || memory > 100) {
            throw new Error(`Utilization outside 0..100 at normalized row ${i + 1}`);
        }
        const key = `${traceId}\u0000${timestamp}`;
        if (!groups.has(key)) groups.set(key, { traceId, timestamp, samples: [] });
        groups.get(key).samples.push({ node, cpu, memory });
    }
    const byTrace = new Map();
    for (const frame of groups.values()) {
        if (!byTrace.has(frame.traceId)) byTrace.set(frame.traceId, []);
        byTrace.get(frame.traceId).push(frame);
    }
    const cpuThreshold = Number(process.env.CPU_OVERLOAD_THRESHOLD || 80);
    const memoryThreshold = Number(process.env.MEMORY_OVERLOAD_THRESHOLD || 90);
    const summaries = [];
    for (const [traceId, frames] of byTrace) {
        frames.sort((a, b) => {
            const left = timestampNumber(a.timestamp);
            const right = timestampNumber(b.timestamp);
            return left !== null && right !== null ? left - right : a.timestamp.localeCompare(b.timestamp);
        });
        if (frames.some((frame) => frame.samples.length < 2)) {
            throw new Error(`Trace ${traceId} has a timestamp with fewer than two nodes; this tool expects multi-node traces.`);
        }
        summaries.push(summarizeTrace(traceId, frames, cpuThreshold, memoryThreshold));
    }
    fs.mkdirSync(outputDir, { recursive: true });
    const json = {
        inputFile: inputPath,
        traceCount: summaries.length,
        summaryUnit: "trace_id; multiple trace IDs are not assumed statistically independent without provenance",
        results: summaries,
        limitation: "Descriptive replay of observed worker-level CPU and memory utilization. This is not a counterfactual scheduling simulation and does not measure latency, energy, PDB compliance, or migration effects."
    };
    fs.writeFileSync(path.join(outputDir, "trace-summary.json"), JSON.stringify(json, null, 2) + "\n");
    const columns = Object.keys(summaries[0]);
    fs.writeFileSync(path.join(outputDir, "per-trace.csv"), [
        columns.join(","),
        ...summaries.map((summary) => columns.map((key) => csvCell(summary[key])).join(",")),
        ""
    ].join("\n"));
    const rows = summaries.map((row) =>
        `| ${row.traceId} | ${row.timeFrames} | ${row.minNodesPerFrame}--${row.maxNodesPerFrame} | ${row.meanNodeCpuPct} | ${row.p95NodeCpuPct} | ${row.meanNodeMemoryPct} | ${row.p95NodeMemoryPct} | ${row.cpuOverloadNodeTicks} | ${row.memoryOverloadNodeTicks} |`
    ).join("\n");
    const markdown = `# Multi-Node Trace Replay Summary

- Input: \`${inputPath}\`
- Trace groups: ${summaries.length}
- CPU overload threshold: ${cpuThreshold}%
- Memory overload threshold: ${memoryThreshold}%

| Trace ID | Frames | Nodes/frame | Mean CPU % | P95 CPU % | Mean memory % | P95 memory % | CPU hot node-ticks | Memory hot node-ticks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${rows}

This is descriptive replay of observed worker utilization. Trace IDs are the unit for later paired evaluation, subject to verifying that each ID is a distinct workload run. It does not measure counterfactual scheduling effects, latency, energy, Kubernetes eviction behavior, or PDB compliance.
`;
    fs.writeFileSync(path.join(outputDir, "trace-summary.md"), markdown);
    console.log(`Summarized ${summaries.length} trace group(s) to ${outputDir}`);
}

try {
    main();
} catch (error) {
    console.error(`[summarize-multinode-trace] ${error.message}`);
    process.exitCode = 1;
}
