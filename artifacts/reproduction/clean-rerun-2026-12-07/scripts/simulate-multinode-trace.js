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

function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function summarize(values) {
    return {
        mean: Number(mean(values).toFixed(4)),
        p95: Number(values.slice().sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * 0.95) - 1)].toFixed(4)),
        max: Number(Math.max(...values).toFixed(4))
    };
}

function pressure(node, cpuLimit, memoryLimit) {
    return Math.max(node.cpuCores / node.cpuCapacity / (cpuLimit / 100), node.memoryGiB / node.memoryCapacity / (memoryLimit / 100));
}

function currentNodes(frame, transfers) {
    const base = new Map(frame.nodes.map((sample) => [sample.name, {
        cpuCores: sample.cpuPct * sample.cpuCapacity / 100,
        memoryGiB: sample.memoryPct * sample.memoryCapacity / 100
    }]));
    const outgoing = new Map();
    for (const transfer of transfers) {
        outgoing.set(transfer.source, (outgoing.get(transfer.source) || 0) + transfer.fraction);
    }
    const used = new Map();
    for (const sample of frame.nodes) {
        const original = base.get(sample.name);
        const movedFraction = outgoing.get(sample.name) || 0;
        used.set(sample.name, {
            cpuCores: original.cpuCores * (1 - movedFraction),
            memoryGiB: original.memoryGiB * (1 - movedFraction)
        });
    }
    for (const transfer of transfers) {
        const original = base.get(transfer.source);
        const destination = used.get(transfer.destination);
        destination.cpuCores += original.cpuCores * transfer.fraction;
        destination.memoryGiB += original.memoryGiB * transfer.fraction;
    }
    return frame.nodes.map((sample) => {
        const load = used.get(sample.name);
        return {
            ...sample,
            cpuCores: load.cpuCores,
            memoryGiB: load.memoryGiB,
            cpuPct: load.cpuCores / sample.cpuCapacity * 100,
            memoryPct: load.memoryGiB / sample.memoryCapacity * 100
        };
    });
}

function simulateTrace(traceId, frames, config, policy) {
    const transfers = [];
    const peakCpu = [];
    const peakMemory = [];
    const imbalance = [];
    const clusterCpu = [];
    const cpuHotNodeTicks = [];
    const memoryHotNodeTicks = [];
    let hotNodeTicks = 0;
    let hotFrames = 0;
    let migrations = 0;
    let migrationsBlocked = 0;
    let movedCpuCores = 0;
    let movedMemoryGiB = 0;
    let conservationError = 0;
    let lastMigrationFrame = -Infinity;
    let totalNodeTicks = 0;

    frames.forEach((frame, frameIndex) => {
        const nodes = currentNodes(frame, transfers);
        totalNodeTicks += nodes.length;
        const cpuUse = nodes.map((node) => node.cpuPct);
        const memoryUse = nodes.map((node) => node.memoryPct);
        const maxCpu = Math.max(...cpuUse);
        const maxMemory = Math.max(...memoryUse);
        peakCpu.push(maxCpu);
        peakMemory.push(maxMemory);
        clusterCpu.push(nodes.reduce((sum, node) => sum + node.cpuCores, 0));
        const cpuAverage = mean(cpuUse);
        imbalance.push(Math.sqrt(mean(cpuUse.map((value) => (value - cpuAverage) ** 2))));
        const cpuHot = nodes.filter((node) => node.cpuPct >= config.cpuThresholdPct).length;
        const memoryHot = nodes.filter((node) => node.memoryPct >= config.memoryThresholdPct).length;
        cpuHotNodeTicks.push(cpuHot);
        memoryHotNodeTicks.push(memoryHot);
        hotNodeTicks += nodes.filter((node) => node.cpuPct >= config.cpuThresholdPct || node.memoryPct >= config.memoryThresholdPct).length;
        if (cpuHot || memoryHot) hotFrames += 1;

        if (policy !== "least_loaded" || frameIndex - lastMigrationFrame < config.cooldownFrames) return;
        const sources = nodes.filter((node) => node.cpuPct >= config.cpuThresholdPct || node.memoryPct >= config.memoryThresholdPct)
            .sort((a, b) => pressure(b, config.cpuThresholdPct, config.memoryThresholdPct) - pressure(a, config.cpuThresholdPct, config.memoryThresholdPct));
        if (!sources.length) return;
        const source = sources[0];
        const sourceBaseline = frame.nodes.find((node) => node.name === source.name);
        const sourceCpuCores = sourceBaseline.cpuPct * sourceBaseline.cpuCapacity / 100;
        const sourceMemoryGiB = sourceBaseline.memoryPct * sourceBaseline.memoryCapacity / 100;
        if (sourceCpuCores + sourceMemoryGiB <= 0) {
            migrationsBlocked += 1;
            return;
        }
        const sourceMovedFraction = transfers
            .filter((transfer) => transfer.source === source.name)
            .reduce((sum, transfer) => sum + transfer.fraction, 0);
        const remainingSourceFraction = Math.max(0, 1 - sourceMovedFraction);
        const destinations = nodes.filter((node) => node.name !== source.name)
            .sort((a, b) => pressure(a, config.cpuThresholdPct, config.memoryThresholdPct) - pressure(b, config.cpuThresholdPct, config.memoryThresholdPct));
        let selected = null;
        for (const destination of destinations) {
            const cpuHeadroom = Math.max(0, destination.cpuCapacity - destination.cpuCores);
            const memoryHeadroom = Math.max(0, destination.memoryCapacity - destination.memoryGiB);
            const cpuFraction = sourceCpuCores > 0 ? cpuHeadroom / sourceCpuCores : Infinity;
            const memoryFraction = sourceMemoryGiB > 0 ? memoryHeadroom / sourceMemoryGiB : Infinity;
            const feasibleFraction = Math.min(config.migrationFraction, remainingSourceFraction, cpuFraction, memoryFraction);
            if (feasibleFraction > 1e-9) {
                selected = { destination, fraction: feasibleFraction };
                break;
            }
        }
        if (!selected) {
            migrationsBlocked += 1;
            return;
        }

        const cpuMoved = sourceCpuCores * selected.fraction;
        const memoryMoved = sourceMemoryGiB * selected.fraction;
        transfers.push({ source: source.name, destination: selected.destination.name, fraction: selected.fraction });
        migrations += 1;
        movedCpuCores += cpuMoved;
        movedMemoryGiB += memoryMoved;
        lastMigrationFrame = frameIndex;
        const after = currentNodes(frame, transfers);
        const beforeCpu = frame.nodes.reduce((sum, sample) => sum + sample.cpuPct * sample.cpuCapacity / 100, 0);
        const beforeMemory = frame.nodes.reduce((sum, sample) => sum + sample.memoryPct * sample.memoryCapacity / 100, 0);
        const afterCpu = after.reduce((sum, node) => sum + node.cpuCores, 0);
        const afterMemory = after.reduce((sum, node) => sum + node.memoryGiB, 0);
        conservationError = Math.max(conservationError, Math.abs(beforeCpu - afterCpu), Math.abs(beforeMemory - afterMemory));
    });

    return {
        traceId,
        policy,
        frameCount: frames.length,
        nodeCount: new Set(frames.flatMap((frame) => frame.nodes.map((node) => node.name))).size,
        meanPeakNodeCpuPct: summarize(peakCpu).mean,
        p95PeakNodeCpuPct: summarize(peakCpu).p95,
        maxNodeCpuPct: summarize(peakCpu).max,
        meanPeakNodeMemoryPct: summarize(peakMemory).mean,
        p95PeakNodeMemoryPct: summarize(peakMemory).p95,
        maxNodeMemoryPct: summarize(peakMemory).max,
        meanCpuImbalanceSdPct: summarize(imbalance).mean,
        meanClusterCpuCores: summarize(clusterCpu).mean,
        totalNodeTicks,
        cpuHotNodeTicks: cpuHotNodeTicks.reduce((sum, value) => sum + value, 0),
        memoryHotNodeTicks: memoryHotNodeTicks.reduce((sum, value) => sum + value, 0),
        nodeTicksWithCpuOrMemoryHot: hotNodeTicks,
        framesWithAnyHotNode: hotFrames,
        cpuHotNodeTickRate: Number((cpuHotNodeTicks.reduce((sum, value) => sum + value, 0) / totalNodeTicks).toFixed(6)),
        memoryHotNodeTickRate: Number((memoryHotNodeTicks.reduce((sum, value) => sum + value, 0) / totalNodeTicks).toFixed(6)),
        anyHotNodeTickRate: Number((hotNodeTicks / totalNodeTicks).toFixed(6)),
        anyHotFrameRate: Number((hotFrames / frames.length).toFixed(6)),
        simulatedMigrations: migrations,
        blockedMigrations: migrationsBlocked,
        syntheticCpuCoresRelocated: Number(movedCpuCores.toFixed(4)),
        syntheticMemoryGiBRelocated: Number(movedMemoryGiB.toFixed(4)),
        conservationError,
        migrationCostUnits: migrations * config.migrationCostUnits,
        actionModel: "Each simulated migration moves the same fraction of the source trace's CPU-core and memory-GiB demand to one destination; that fraction applies to later demand in the source trace. The fraction is capped by both destination capacities."
    };
}

function loadTraces(inputPath) {
    const lines = fs.readFileSync(inputPath, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) throw new Error("Normalized CSV has no data rows.");
    const headers = parseCsvLine(lines[0]);
    const required = ["trace_id", "timestamp", "node", "cpu_pct", "memory_pct", "cpu_capacity_cores", "memory_capacity_gib"];
    const column = Object.fromEntries(required.map((key) => {
        const index = headers.indexOf(key);
        if (index < 0) throw new Error(`Input is missing required column: ${key}`);
        return [key, index];
    }));
    const groups = new Map();
    for (let i = 1; i < lines.length; i += 1) {
        const values = parseCsvLine(lines[i]);
        const traceId = values[column.trace_id];
        const timestamp = values[column.timestamp];
        const name = values[column.node];
        const cpuPct = Number(values[column.cpu_pct]);
        const memoryPct = Number(values[column.memory_pct]);
        const cpuCapacity = Number(values[column.cpu_capacity_cores]);
        const memoryCapacity = Number(values[column.memory_capacity_gib]);
        if (!traceId || !timestamp || !name || ![cpuPct, memoryPct, cpuCapacity, memoryCapacity].every(Number.isFinite)) {
            throw new Error(`Missing values at normalized row ${i + 1}; the simulator requires CPU and memory capacity for each node.`);
        }
        if (cpuCapacity <= 0 || memoryCapacity <= 0 || cpuPct < 0 || memoryPct < 0) {
            throw new Error(`Invalid capacity or utilization at normalized row ${i + 1}.`);
        }
        const key = `${traceId}\u0000${timestamp}`;
        if (!groups.has(key)) groups.set(key, { traceId, timestamp, nodes: [] });
        groups.get(key).nodes.push({ name, cpuPct, memoryPct, cpuCapacity, memoryCapacity });
    }
    const traces = new Map();
    for (const frame of groups.values()) {
        if (frame.nodes.length < 2) throw new Error(`Trace ${frame.traceId} at ${frame.timestamp} has fewer than two nodes.`);
        const known = new Map();
        for (const node of frame.nodes) {
            const prior = known.get(node.name);
            if (prior && (prior.cpuCapacity !== node.cpuCapacity || prior.memoryCapacity !== node.memoryCapacity)) {
                throw new Error(`Conflicting capacity for ${frame.traceId}/${node.name} at ${frame.timestamp}.`);
            }
            if (prior) {
                prior.cpuSum += node.cpuPct;
                prior.memorySum += node.memoryPct;
                prior.count += 1;
            } else {
                known.set(node.name, { ...node, cpuSum: node.cpuPct, memorySum: node.memoryPct, count: 1 });
            }
        }
        frame.nodes = [...known.values()].map((node) => ({
            name: node.name,
            cpuPct: node.cpuSum / node.count,
            memoryPct: node.memorySum / node.count,
            cpuCapacity: node.cpuCapacity,
            memoryCapacity: node.memoryCapacity
        }));
        if (!traces.has(frame.traceId)) traces.set(frame.traceId, []);
        traces.get(frame.traceId).push(frame);
    }
    const sortValue = (value) => {
        const numeric = Number(value);
        if (Number.isFinite(numeric)) return numeric;
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) ? parsed : null;
    };
    for (const frames of traces.values()) {
        frames.sort((a, b) => {
            const left = sortValue(a.timestamp);
            const right = sortValue(b.timestamp);
            return left !== null && right !== null ? left - right : a.timestamp.localeCompare(b.timestamp);
        });
        const expectedNodes = frames[0].nodes.map((node) => node.name).sort().join("\u0000");
        if (frames.some((frame) => frame.nodes.map((node) => node.name).sort().join("\u0000") !== expectedNodes)) {
            throw new Error("A trace_id has changing node coverage. Split it into stable-node segments or define and document an explicit node-join rule before simulation.");
        }
    }
    return traces;
}

function main() {
    const input = process.env.TRACE_INPUT_CSV;
    const label = process.env.TRACE_EXPERIMENT_LABEL || "multinode-counterfactual";
    if (!input) throw new Error("Set TRACE_INPUT_CSV to a normalized multi-node CSV.");
    const config = {
        cpuThresholdPct: Number(process.env.CPU_OVERLOAD_THRESHOLD || 80),
        memoryThresholdPct: Number(process.env.MEMORY_OVERLOAD_THRESHOLD || 90),
        migrationFraction: Number(process.env.MIGRATION_FRACTION || 0.1),
        cooldownFrames: Number(process.env.MIGRATION_COOLDOWN_FRAMES || 3),
        migrationCostUnits: Number(process.env.MIGRATION_COST_UNITS || 1)
    };
    if (!(config.cpuThresholdPct > 0 && config.cpuThresholdPct <= 100 && config.memoryThresholdPct > 0 && config.memoryThresholdPct <= 100)) {
        throw new Error("Overload thresholds must be in (0,100].");
    }
    if (!(config.migrationFraction > 0 && config.migrationFraction <= 1 && config.cooldownFrames >= 0)) {
        throw new Error("Migration fraction must be in (0,1], and cooldown frames must be nonnegative.");
    }
    const inputPath = path.resolve(input);
    const traces = loadTraces(inputPath);
    const results = [];
    for (const [traceId, frames] of traces) {
        results.push(simulateTrace(traceId, frames, config, "no_action"));
        results.push(simulateTrace(traceId, frames, config, "least_loaded"));
    }
    const outputDir = path.resolve(process.env.TRACE_OUTPUT_DIR || path.join("artifacts", "trace-experiments", label));
    fs.mkdirSync(outputDir, { recursive: true });
    const manifest = {
        inputFile: inputPath,
        policies: ["no_action", "least_loaded"],
        config,
        traceCount: traces.size,
        resultsUnit: "one trace_id per policy; trace independence depends on source run provenance",
        assumptions: [
            "Observed worker CPU and memory percentages are converted to absolute use using supplied node capacities.",
            "least_loaded is a counterfactual simulator policy, not the existing LSTM/DQN controller.",
            "A migration relocates an equal fraction of the source trace's CPU-core and memory demand; source/destination Pod identity, restart delay, PDB, latency, and energy effects are not observed.",
            "The transfer fraction applies to later source-trace demand; vary MIGRATION_FRACTION and thresholds for sensitivity analysis."
        ],
        results
    };
    fs.writeFileSync(path.join(outputDir, "simulation-results.json"), JSON.stringify(manifest, null, 2) + "\n");
    const tableRows = results.map((row) =>
        `| ${row.traceId} | ${row.policy} | ${row.anyHotFrameRate} | ${row.cpuHotNodeTickRate} | ${row.memoryHotNodeTickRate} | ${row.p95PeakNodeCpuPct} | ${row.p95PeakNodeMemoryPct} | ${row.simulatedMigrations} | ${row.blockedMigrations} |`
    ).join("\n");
    const markdown = `# Trace-Driven Multi-Node Counterfactual Simulation

- Input: \`${inputPath}\`
- Trace groups: ${traces.size}
- Assumptions: CPU threshold ${config.cpuThresholdPct}%, memory threshold ${config.memoryThresholdPct}%, migration fraction ${config.migrationFraction}, cooldown ${config.cooldownFrames} frames.

| Trace ID | Policy | Frames with any hot node | CPU hot node-tick rate | Memory hot node-tick rate | P95 peak CPU % | P95 peak memory % | Simulated migrations | Blocked migrations |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${tableRows}

The least-loaded policy is a simplified counterfactual model. It moves aggregate load fractions rather than real Pods. Treat differences as simulator outcomes under stated assumptions, not measured Kubernetes scheduling or production outcomes. Run sensitivity analysis over thresholds and migration fractions before making a research claim.
`;
    fs.writeFileSync(path.join(outputDir, "simulation-results.md"), markdown);
    console.log(`Simulated ${traces.size} trace group(s) under two policies in ${outputDir}`);
}

try {
    main();
} catch (error) {
    console.error(`[simulate-multinode-trace] ${error.message}`);
    process.exitCode = 1;
}
