const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const readline = require("readline");

function parseCsvLine(line) {
    const values = [];
    let value = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
        const char = line[index];
        if (char === '"') {
            if (quoted && line[index + 1] === '"') {
                value += '"';
                index += 1;
            } else {
                quoted = !quoted;
            }
        } else if (char === "," && !quoted) {
            values.push(value);
            value = "";
        } else {
            value += char;
        }
    }
    values.push(value);
    return values;
}

function columnIndex(headers, configured, aliases, required) {
    if (configured) {
        const index = headers.findIndex((header) => header.toLowerCase() === configured.toLowerCase());
        if (index >= 0) return index;
        throw new Error(`Configured column "${configured}" was not found. Headers: ${headers.join(", ")}`);
    }
    const index = headers.findIndex((header) => aliases.includes(header.trim().toLowerCase()));
    if (index >= 0) return index;
    if (required) {
        throw new Error(`Could not identify a required column. Set the corresponding TRACE_*_COLUMN variable. Headers: ${headers.join(", ")}`);
    }
    return -1;
}

function asPercent(value, mode, label, rowNumber) {
    const number = Number(String(value).trim().replace(/%$/, ""));
    if (!Number.isFinite(number)) throw new Error(`Invalid ${label} value at input row ${rowNumber}: ${value}`);
    const percent = mode === "fraction" ? number * 100 : number;
    if (percent < 0 || percent > 100) {
        throw new Error(`${label} at input row ${rowNumber} resolves to ${percent}; expected 0..100. Check TRACE_${label.toUpperCase()}_MODE.`);
    }
    return Number(percent.toFixed(4));
}

function optionalCapacity(value, label, rowNumber) {
    if (String(value ?? "").trim() === "") return "";
    const capacity = Number(value);
    if (!Number.isFinite(capacity) || capacity <= 0) {
        throw new Error(`Invalid ${label} capacity at input row ${rowNumber}: ${value}`);
    }
    return Number(capacity.toFixed(6));
}

function csvEscape(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

async function fileSha256(filePath) {
    const hash = crypto.createHash("sha256");
    for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
    return hash.digest("hex");
}

function readCapacityMap(filePath) {
    if (!filePath) return new Map();
    const rows = fs.readFileSync(path.resolve(filePath), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean).map(parseCsvLine);
    if (rows.length < 2) throw new Error("TRACE_CAPACITY_CSV has no data rows.");
    const headers = rows[0].map((header) => header.trim());
    const nodeIndex = columnIndex(headers, process.env.CAPACITY_NODE_COLUMN, ["node", "node_name", "worker", "hostname", "host"], true);
    const clusterIndex = columnIndex(headers, process.env.CAPACITY_CLUSTER_COLUMN, ["cluster", "cluster_id"], false);
    const cpuIndex = columnIndex(headers, process.env.CAPACITY_CPU_COLUMN, ["cpu_capacity_cores", "cpu_cores", "allocatable_cpu_cores"], true);
    const memoryIndex = columnIndex(headers, process.env.CAPACITY_MEMORY_COLUMN, ["memory_capacity_gib", "memory_gib", "allocatable_memory_gib"], true);
    const result = new Map();
    for (let i = 1; i < rows.length; i += 1) {
        const node = rows[i][nodeIndex]?.trim();
        const cluster = clusterIndex >= 0 ? rows[i][clusterIndex]?.trim() || "" : "";
        const cpuCapacity = optionalCapacity(rows[i][cpuIndex], "CPU cores", i + 1);
        const memoryCapacity = optionalCapacity(rows[i][memoryIndex], "memory GiB", i + 1);
        if (!node || !cpuCapacity || !memoryCapacity) throw new Error(`Invalid node-capacity row ${i + 1}.`);
        const value = { cpuCapacity, memoryCapacity };
        result.set(`${cluster}/${node}`, value);
        if (!cluster) result.set(node, value);
    }
    return result;
}

async function main() {
    const source = process.env.TRACE_SOURCE_CSV;
    const output = process.env.TRACE_OUTPUT_CSV;
    if (!source || !output) {
        throw new Error("Set TRACE_SOURCE_CSV and TRACE_OUTPUT_CSV. Column names may be set with TRACE_TIME_COLUMN, TRACE_NODE_COLUMN, TRACE_CPU_COLUMN, TRACE_MEMORY_COLUMN, TRACE_ID_COLUMN, TRACE_CPU_CAPACITY_COLUMN, and TRACE_MEMORY_CAPACITY_COLUMN. A separate node inventory may be provided as TRACE_CAPACITY_CSV.");
    }
    const sourcePath = path.resolve(source);
    const outputPath = path.resolve(output);
    const capacityMap = readCapacityMap(process.env.TRACE_CAPACITY_CSV);
    if (!fs.existsSync(sourcePath)) throw new Error(`Input CSV does not exist: ${sourcePath}`);
    const reader = readline.createInterface({ input: fs.createReadStream(sourcePath, { encoding: "utf8" }), crlfDelay: Infinity });
    let headers = null;
    let indices = null;
    let outputStream = null;
    let inputRows = 0;
    const traceIds = new Set();
    const nodes = new Set();
    const timestamps = new Set();
    const outputColumns = ["trace_id", "timestamp", "node", "cpu_pct", "memory_pct", "cluster", "scenario", "cpu_capacity_cores", "memory_capacity_gib"];
    const outputDirectory = path.dirname(outputPath);
    fs.mkdirSync(outputDirectory, { recursive: true });
    outputStream = fs.createWriteStream(outputPath, { encoding: "utf8" });
    outputStream.write(outputColumns.join(",") + "\n");

    const configure = (headerLine) => {
        headers = parseCsvLine(headerLine).map((header) => header.trim());
        indices = {
        time: columnIndex(headers, process.env.TRACE_TIME_COLUMN, ["timestamp", "time", "datetime", "time_s", "timestamp_s", "ts"], true),
        node: columnIndex(headers, process.env.TRACE_NODE_COLUMN, ["node", "node_name", "worker", "worker_name", "hostname", "host", "instance"], true),
        cpu: columnIndex(headers, process.env.TRACE_CPU_COLUMN, ["cpu_pct", "cpu_percent", "cpu_utilization", "cpu_utilization_pct", "cpu_usage_pct", "cpu"], true),
        memory: columnIndex(headers, process.env.TRACE_MEMORY_COLUMN, ["memory_pct", "memory_percent", "memory_utilization", "memory_utilization_pct", "memory_usage_pct", "mem_pct"], true),
        trace: columnIndex(headers, process.env.TRACE_ID_COLUMN, ["trace_id", "experiment_id", "run_id", "scenario_id"], false),
        cluster: columnIndex(headers, process.env.TRACE_CLUSTER_COLUMN, ["cluster", "cluster_id"], false),
        scenario: columnIndex(headers, process.env.TRACE_SCENARIO_COLUMN, ["scenario", "profile", "workload"], false),
        cpuCapacity: columnIndex(headers, process.env.TRACE_CPU_CAPACITY_COLUMN, ["cpu_capacity_cores", "cpu_cores", "allocatable_cpu_cores"], false),
        memoryCapacity: columnIndex(headers, process.env.TRACE_MEMORY_CAPACITY_COLUMN, ["memory_capacity_gib", "memory_gib", "allocatable_memory_gib"], false)
        };
    };
    const cpuMode = process.env.TRACE_CPU_MODE || "percent";
    const memoryMode = process.env.TRACE_MEMORY_MODE || "percent";
    if (!["percent", "fraction"].includes(cpuMode) || !["percent", "fraction"].includes(memoryMode)) {
        throw new Error("TRACE_CPU_MODE and TRACE_MEMORY_MODE must be 'percent' or 'fraction'.");
    }

    try {
      let lineNumber = 0;
      for await (const line of reader) {
        lineNumber += 1;
        if (lineNumber === 1) {
            configure(line.replace(/^\uFEFF/, ""));
            continue;
        }
        if (!line.length) continue;
        if (!headers) throw new Error("Input CSV has no header.");
        const values = parseCsvLine(line);
        if (values.length !== headers.length) throw new Error(`Input row ${lineNumber} has ${values.length} fields; expected ${headers.length}.`);
        const time = values[indices.time].trim();
        const node = values[indices.node].trim();
        if (!time || !node) throw new Error(`Input row ${lineNumber} is missing a timestamp or node.`);
        const cluster = indices.cluster >= 0 ? values[indices.cluster].trim() : "";
        const scenario = indices.scenario >= 0 ? values[indices.scenario].trim() : "";
        const trace = indices.trace >= 0 ? values[indices.trace].trim() : "";
        const traceId = [scenario, cluster, trace].filter(Boolean).join("/") || "trace-1";
        const inventory = capacityMap.get(`${cluster}/${node}`) || capacityMap.get(node);
        const sourceCpuCapacity = indices.cpuCapacity >= 0 ? optionalCapacity(values[indices.cpuCapacity], "CPU cores", lineNumber) : "";
        const sourceMemoryCapacity = indices.memoryCapacity >= 0 ? optionalCapacity(values[indices.memoryCapacity], "memory GiB", lineNumber) : "";
        const cpuCapacity = sourceCpuCapacity || inventory?.cpuCapacity || "";
        const memoryCapacity = sourceMemoryCapacity || inventory?.memoryCapacity || "";
        const row = [
            traceId,
            time,
            node,
            asPercent(values[indices.cpu], cpuMode, "cpu", lineNumber),
            asPercent(values[indices.memory], memoryMode, "memory", lineNumber),
            cluster,
            scenario,
            cpuCapacity,
            memoryCapacity
        ];
        if (!outputStream.write(row.map(csvEscape).join(",") + "\n")) {
            await new Promise((resolve) => outputStream.once("drain", resolve));
        }
        inputRows += 1;
        traceIds.add(traceId);
        nodes.add(`${cluster}/${node}`);
        timestamps.add(time);
      }
    } finally {
      reader.close();
      outputStream.end();
      await new Promise((resolve, reject) => {
          outputStream.on("finish", resolve);
          outputStream.on("error", reject);
      });
    }
    if (!inputRows) throw new Error("Input CSV has no data rows.");
    const manifest = {
        sourceFile: sourcePath,
        sourceSha256: await fileSha256(sourcePath),
        outputFile: outputPath,
        inputRows,
        traceCount: traceIds.size,
        nodeCount: nodes.size,
        distinctTimestamps: timestamps.size,
        cpuMode,
        memoryMode,
        capacityInventoryFile: process.env.TRACE_CAPACITY_CSV ? path.resolve(process.env.TRACE_CAPACITY_CSV) : null,
        capacityInventorySha256: process.env.TRACE_CAPACITY_CSV ? await fileSha256(path.resolve(process.env.TRACE_CAPACITY_CSV)) : null,
        normalizedColumns: outputColumns,
        note: "Uses observed worker CPU and memory percentages. Trace sampling intervals and scenario labels are preserved. Capacities are copied only when present in the source; otherwise they remain blank. Battery, temperature, Pod identity, and latency are never inferred."
    };
    fs.writeFileSync(outputPath.replace(/\.csv$/i, ".manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    console.log(`Normalized ${inputRows} rows, ${traceIds.size} trace(s), ${nodes.size} node(s) to ${outputPath}`);
}

main().catch((error) => {
    console.error(`[normalize-multinode-trace] ${error.message}`);
    process.exitCode = 1;
});
