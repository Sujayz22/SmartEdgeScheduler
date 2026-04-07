const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { summarizeMetrics } = require("./metrics-summary");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const RUNS_ROOT = path.join(PROJECT_ROOT, "artifacts", "runs");

function ensureDirectory(directoryPath) {
    fs.mkdirSync(directoryPath, { recursive: true });
}

function getEnvNumber(name, fallback) {
    const value = Number(process.env[name]);
    return Number.isFinite(value) ? value : fallback;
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
            stdio: "inherit"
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
            forceFallbackPolicy: process.env.FORCE_FALLBACK_POLICY === "true",
            disableDqnTraining: process.env.DISABLE_DQN_TRAINING === "true",
            forceMovingAveragePredictor: process.env.FORCE_MOVING_AVERAGE_PREDICTOR === "true",
            disableLstmTraining: process.env.DISABLE_LSTM_TRAINING === "true"
        },
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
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

    const plotResult = await tryRunCommand("py", ["-3", "plot.py"], {
        PLOT_METRICS_PATH: config.metricsPath,
        PLOT_OUTPUT_DIR: config.outputDir
    });
    if (!plotResult.success) {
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
