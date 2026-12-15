const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SOURCE_PATH = path.join(ROOT, "data", "normalized", "codef-experiment3-worker.csv");
const OUTPUT_DIR = path.join(ROOT, "artifacts", "traces", "codef");
const WINDOW_SIZE = 200;
const POD_COLUMNS = ["edge-api", "edge-worker", "edge-cache"];

function sha256(filePath) {
    return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function parseCodefCsv(filePath) {
    const lines = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/);
    const headers = lines[0].split(",");
    const tsIndex = headers.indexOf("timestamp");
    const cpuIndex = headers.indexOf("cpu_pct");
    if (tsIndex < 0 || cpuIndex < 0) {
        throw new Error(`Missing timestamp or cpu_pct column in ${filePath}`);
    }
    return lines.slice(1).map((line) => {
        const fields = line.split(",");
        return {
            timestamp: fields[tsIndex],
            cpuPct: Number(fields[cpuIndex])
        };
    });
}

function main() {
    if (!fs.existsSync(SOURCE_PATH)) {
        throw new Error(`Normalized CODEF trace not found: ${SOURCE_PATH}`);
    }
    const rows = parseCodefCsv(SOURCE_PATH);
    const windowCount = Math.floor(rows.length / WINDOW_SIZE);
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    const manifestWindows = [];
    for (let w = 0; w < windowCount; w += 1) {
        const windowId = `w${String(w + 1).padStart(2, "0")}`;
        const slice = rows.slice(w * WINDOW_SIZE, (w + 1) * WINDOW_SIZE);
        const fileName = `seed-${windowId}-codef.csv`;
        const filePath = path.join(OUTPUT_DIR, fileName);
        const header = ["tick", "profile", ...POD_COLUMNS].join(",");
        const body = slice.map((row, idx) => {
            const val = Number(row.cpuPct.toFixed(6));
            return [idx + 1, "codef", val, val, val].join(",");
        });
        fs.writeFileSync(filePath, [header, ...body].join("\n") + "\n", "utf8");

        const cpus = slice.map((r) => r.cpuPct);
        const meanCpu = Number((cpus.reduce((a, b) => a + b, 0) / cpus.length).toFixed(4));
        const maxCpu = Number(Math.max(...cpus).toFixed(4));
        const ticksGe72 = cpus.filter((v) => v >= 72).length;
        manifestWindows.push({
            windowId,
            regime: ticksGe72 >= 10 ? "active" : "low_load",
            startTimestamp: slice[0].timestamp,
            endTimestamp: slice[slice.length - 1].timestamp,
            meanCpu,
            maxCpu,
            ticksGe72,
            path: path.relative(ROOT, filePath).replace(/\\/g, "/"),
            sha256: sha256(filePath)
        });
    }

    const manifest = {
        sourceCsv: path.relative(ROOT, SOURCE_PATH).replace(/\\/g, "/"),
        sourceSha256: sha256(SOURCE_PATH),
        windowSize: WINDOW_SIZE,
        windowCount,
        profile: "codef",
        note: "Non-overlapping 200-tick windows of CODEF Experiment 3 worker CPU utilization. Action, battery, and thermal transitions remain simulator-modeled during replay.",
        windows: manifestWindows
    };
    fs.writeFileSync(path.join(OUTPUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
    console.log(`[codef-windows] Exported ${windowCount} windows to ${path.relative(ROOT, OUTPUT_DIR)}`);
}

main();
