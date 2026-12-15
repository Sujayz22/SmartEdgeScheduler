const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const TRACE_DIR = path.resolve(process.env.TRACE_OUTPUT_DIR || "artifacts/traces");

function sha256(filePath) {
    return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function runWorker(seed, profile, ticks, tracePath) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [__filename, "--worker"], {
            cwd: ROOT,
            env: {
                ...process.env,
                RANDOM_SEED: String(seed),
                MAX_TICKS: String(ticks),
                SIMULATOR_WORKLOAD_PROFILE: profile,
                REACTIVE_SIMULATOR: "true",
                USE_PROMETHEUS: "false",
                SIMULATOR_TRACE_PATH: "",
                EXOGENOUS_TRACE_OUTPUT: tracePath
            },
            stdio: "inherit"
        });
        child.on("error", reject);
        child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(`Trace export failed for seed=${seed}, profile=${profile}, exit=${code}`)));
    });
}

async function worker() {
    process.env.REACTIVE_SIMULATOR = "true";
    process.env.USE_PROMETHEUS = "false";
    const ticks = Number(process.env.MAX_TICKS || 200);
    if (!Number.isInteger(ticks) || ticks <= 0) throw new Error("MAX_TICKS must be a positive integer.");
    const { getCPUUsage } = require("../metrics");
    for (let tick = 0; tick < ticks; tick += 1) await getCPUUsage();
}

async function main() {
    if (process.argv[2] === "--worker") return worker();
    const seeds = (process.env.SEEDS || "50001,50003,50007,50011,50013,50017,50021,50023,50027,50031,50033,50037,50041,50047,50051,50053,50057,50059,50063,50069")
        .split(",").map((value) => value.trim()).filter(Boolean);
    const profiles = (process.env.SIMULATOR_PROFILES || "normal,migration_stress")
        .split(",").map((value) => value.trim()).filter(Boolean);
    const ticks = Number(process.env.MAX_TICKS || 200);
    fs.mkdirSync(TRACE_DIR, { recursive: true });
    const records = [];
    for (const profile of profiles) {
        for (const seed of seeds) {
            const file = `seed-${seed}-${profile}.csv`;
            const tracePath = path.join(TRACE_DIR, file);
            await runWorker(seed, profile, ticks, tracePath);
            records.push({ seed, profile, ticks, file, sha256: sha256(tracePath) });
        }
    }
    const manifest = {
        schema: "smart-edge-scheduler.exogenous-trace.v1",
        generatedAt: new Date().toISOString(),
        nodeVersion: process.version,
        generator: "metrics.js createSimulatedCPUUsage; raw pre-action CPU demand per simulated Pod",
        randomStreams: "Workload stream only; policy and predictor randomness are not included.",
        records
    };
    fs.writeFileSync(path.join(TRACE_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));
    console.log(`[trace-export] Wrote ${records.length} traces to ${path.relative(ROOT, TRACE_DIR)}`);
}

main().catch((error) => {
    console.error(`[trace-export] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
