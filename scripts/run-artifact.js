const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");
const { summarizeMetrics } = require("./metrics-summary");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const RUNS_ROOT = path.join(PROJECT_ROOT, "artifacts", "runs");
const CHILD_STDIO = process.env.QUIET_ARTIFACT === "true" ? "ignore" : "inherit";

function isTfjsNodeAvailable() {
    try {
        require.resolve("@tensorflow/tfjs-node");
        return true;
    } catch (error) {
        return false;
    }
}

function ensureDirectory(directoryPath) {
    fs.mkdirSync(directoryPath, { recursive: true });
}

function getEnvNumber(name, fallback) {
    const value = Number(process.env[name]);
    return Number.isFinite(value) ? value : fallback;
}

function sha256(filePath) {
    return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function sanitizeLabel(value) {
    return String(value)
        .trim()
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "default-run";
}

function getRunConfig() {
    const seed = process.env.RANDOM_SEED || "42";
    const ticks = getEnvNumber("MAX_TICKS", 120);
    const tickIntervalMs = getEnvNumber("TICK_INTERVAL_MS", 5000);
    const label = sanitizeLabel(process.env.RUN_LABEL || `seed-${seed}_ticks-${ticks}`);
    const outputDir = path.join(RUNS_ROOT, label);
    const variant = process.env.RUN_VARIANT || "main";

    return {
        seed: String(seed),
        ticks,
        tickIntervalMs,
        label,
        variant,
        outputDir,
        metricsPath: path.join(outputDir, "metrics.csv")
    };
}

function runCommand(command, args, extraEnv) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: PROJECT_ROOT,
            env: { ...process.env, ...extraEnv },
            stdio: CHILD_STDIO
        });

        child.on("error", reject);
        child.on("exit", (code) => {
            if (code === 0) {
                resolve();
                return;
            }

            reject(new Error(`${command} ${args.join(" ")} exited with code ${code}`));
        });
    });
}

async function tryRunCommand(command, args, extraEnv) {
    try {
        await runCommand(command, args, extraEnv);
        return {
            success: true,
            command: `${command} ${args.join(" ")}`
        };
    } catch (error) {
        return {
            success: false,
            command: `${command} ${args.join(" ")}`,
            error: error.message
        };
    }
}

function buildManifest(config) {
    const tracePath = process.env.SIMULATOR_TRACE_PATH || "";
    const resolvedTracePath = tracePath ? path.resolve(tracePath) : "";
    if (resolvedTracePath && !fs.existsSync(resolvedTracePath)) throw new Error(`SIMULATOR_TRACE_PATH does not exist: ${resolvedTracePath}`);
    return {
        runLabel: config.label,
        runVariant: config.variant,
        randomSeed: config.seed,
        maxTicks: config.ticks,
        tickIntervalMs: config.tickIntervalMs,
        metricsPath: path.relative(PROJECT_ROOT, config.metricsPath),
        figureFiles: [
            path.relative(PROJECT_ROOT, path.join(config.outputDir, "cpu_vs_pred.png")),
            path.relative(PROJECT_ROOT, path.join(config.outputDir, "battery.png"))
        ],
        controllerMode: {
            policyProfile: process.env.POLICY_PROFILE || "",
            forceFallbackPolicy: process.env.FORCE_FALLBACK_POLICY === "true",
            forceOraclePredictor: process.env.FORCE_ORACLE_PREDICTOR === "true",
            disableDqnTraining: process.env.DISABLE_DQN_TRAINING === "true",
            forceMovingAveragePredictor: process.env.FORCE_MOVING_AVERAGE_PREDICTOR === "true",
            disableLstmTraining: process.env.DISABLE_LSTM_TRAINING === "true",
            ...(process.env.ACTION_CONDITIONED_PREDICTOR === "true"
                ? { actionConditionedPredictor: true }
                : {})
        },
        dataSources: {
            usePrometheus: process.env.USE_PROMETHEUS === "true",
            reactiveSimulator: process.env.REACTIVE_SIMULATOR === "true",
            simulatorWorkloadProfile: process.env.SIMULATOR_WORKLOAD_PROFILE || "normal",
            nodeMetricsPath: process.env.NODE_METRICS_PATH || "/tmp/edge-metrics/node-status.txt",
            exogenousTrace: resolvedTracePath ? {
                path: path.relative(PROJECT_ROOT, resolvedTracePath),
                sha256: sha256(resolvedTracePath)
            } : null
        },
        simulatorAssumptions: {
            actionEffectScale: getEnvNumber("SIM_ACTION_EFFECT_SCALE", 1),
            actionDurationScale: getEnvNumber("SIM_ACTION_DURATION_SCALE", 1),
            actionCostScale: getEnvNumber("SIM_ACTION_COST_SCALE", 1),
            batteryDrainScale: getEnvNumber("SIM_BATTERY_DRAIN_SCALE", 1),
            temperatureGainScale: getEnvNumber("SIM_TEMPERATURE_GAIN_SCALE", 1)
        },
        sourceSha256: {
            metricsJs: sha256(path.join(PROJECT_ROOT, "metrics.js")),
            controllerJs: sha256(path.join(PROJECT_ROOT, "controller.js")),
            packageLock: sha256(path.join(PROJECT_ROOT, "package-lock.json"))
        },
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        tfjsNodeAvailable: isTfjsNodeAvailable(),
        startedAt: new Date().toISOString()
    };
}

async function main() {
    const config = getRunConfig();
    ensureDirectory(config.outputDir);

    const manifestPath = path.join(config.outputDir, "manifest.json");
    const manifest = buildManifest(config);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

    await runCommand("node", ["controller.js"], {
        RANDOM_SEED: config.seed,
        MAX_TICKS: String(config.ticks),
        TICK_INTERVAL_MS: String(config.tickIntervalMs),
        METRICS_LOG_PATH: config.metricsPath
    });

    const plotResult = process.env.SKIP_PLOTS === "true"
        ? { success: false, command: "skipped", error: "SKIP_PLOTS=true" }
        : await tryRunCommand("py", ["-3", "plot.py"], {
            PLOT_METRICS_PATH: config.metricsPath,
            PLOT_OUTPUT_DIR: config.outputDir
        });
    if (!plotResult.success && process.env.SKIP_PLOTS !== "true") {
        console.warn(`[artifact] Plot generation skipped: ${plotResult.error}`);
    }

    const completedManifest = {
        ...manifest,
        summary: summarizeMetrics(config.metricsPath),
        plotStatus: plotResult,
        completedAt: new Date().toISOString()
    };
    fs.writeFileSync(manifestPath, JSON.stringify(completedManifest, null, 2));

    console.log(`[artifact] Run complete: ${path.relative(PROJECT_ROOT, config.outputDir)}`);
}

main().catch((error) => {
    console.error(`[artifact] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
