const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const COMPARISONS_ROOT = path.join(PROJECT_ROOT, "artifacts", "comparisons");

const VARIANT_PROFILES = Object.freeze({
    main: {
        runVariant: "main",
        env: {
            FORCE_FALLBACK_POLICY: "false",
            DISABLE_DQN_TRAINING: "false",
            FORCE_MOVING_AVERAGE_PREDICTOR: "false",
            DISABLE_LSTM_TRAINING: "false"
        }
    },
    baseline: {
        runVariant: "baseline",
        env: {
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    },
    predictor_only: {
        runVariant: "predictor-only",
        env: {
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "false",
            DISABLE_LSTM_TRAINING: "false"
        }
    },
    kubernetes_default: {
        runVariant: "kubernetes-default",
        env: {
            FORCE_IGNORE_POLICY: "true",
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    }
});

function ensureDirectory(directoryPath) {
    fs.mkdirSync(directoryPath, { recursive: true });
}

function sanitizeLabel(value) {
    return String(value)
        .trim()
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "comparison";
}

function getEnvNumber(name, fallback) {
    const value = Number(process.env[name]);
    return Number.isFinite(value) ? value : fallback;
}

function runNodeScript(scriptPath, extraEnv) {
    return new Promise((resolve, reject) => {
        const child = spawn("node", [scriptPath], {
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

            reject(new Error(`node ${scriptPath} exited with code ${code}`));
        });
    });
}

function readJson(jsonPath) {
    return JSON.parse(fs.readFileSync(jsonPath, "utf8"));
}

function buildComparison(leftManifest, rightManifest) {
    const leftSummary = leftManifest.summary || {};
    const rightSummary = rightManifest.summary || {};

    return {
        predictionMaeDelta: round((leftSummary.predictionMae || 0) - (rightSummary.predictionMae || 0)),
        predictionRmseDelta: round((leftSummary.predictionRmse || 0) - (rightSummary.predictionRmse || 0)),
        avgCpuDelta: round((leftSummary.avgCpu || 0) - (rightSummary.avgCpu || 0)),
        avgPredictedDelta: round((leftSummary.avgPredicted || 0) - (rightSummary.avgPredicted || 0)),
        avgBatteryDelta: round((leftSummary.avgBattery || 0) - (rightSummary.avgBattery || 0)),
        minBatteryDelta: round((leftSummary.minBattery || 0) - (rightSummary.minBattery || 0)),
        interventionCostDelta: round((leftSummary.interventionCost || 0) - (rightSummary.interventionCost || 0)),
        leftActionCounts: leftSummary.actionCounts || {},
        rightActionCounts: rightSummary.actionCounts || {}
    };
}

function round(value) {
    return Number(value.toFixed(4));
}

function createComparisonCsv(leftManifest, rightManifest) {
    const headers = [
        "variant",
        "runLabel",
        "tickCount",
        "avgCpu",
        "avgPredicted",
        "predictionMae",
        "predictionRmse",
        "avgBattery",
        "minBattery",
        "avgTemp",
        "ignoreCount",
        "resizeCount",
        "migrateCount",
        "interventionCost"
    ];

    const manifests = [leftManifest, rightManifest];
    const rows = manifests.map((manifest) => {
        const summary = manifest.summary || {};
        const actions = summary.actionCounts || {};

        return [
            manifest.runVariant,
            manifest.runLabel,
            summary.tickCount || 0,
            summary.avgCpu || 0,
            summary.avgPredicted || 0,
            summary.predictionMae || 0,
            summary.predictionRmse || 0,
            summary.avgBattery || 0,
            summary.minBattery || 0,
            summary.avgTemp || 0,
            actions.IGNORE || 0,
            actions.RESIZE || 0,
            actions.MIGRATE || 0,
            summary.interventionCost || 0
        ].join(",");
    });

    return [headers.join(","), ...rows].join("\n");
}

function createComparisonMarkdown(leftManifest, rightManifest, deltas) {
    return `# Variant Comparison

- Left run: \`${leftManifest.runLabel}\` (${leftManifest.runVariant})
- Right run: \`${rightManifest.runLabel}\` (${rightManifest.runVariant})
- Shared seed: \`${leftManifest.randomSeed}\`
- Shared tick budget: \`${leftManifest.maxTicks}\`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Predicted | Avg Battery | Min Battery | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ${leftManifest.runVariant} | ${leftManifest.summary.predictionMae} | ${leftManifest.summary.predictionRmse} | ${leftManifest.summary.avgCpu} | ${leftManifest.summary.avgPredicted} | ${leftManifest.summary.avgBattery} | ${leftManifest.summary.minBattery} | ${leftManifest.summary.interventionCost || 0} |
| ${rightManifest.runVariant} | ${rightManifest.summary.predictionMae} | ${rightManifest.summary.predictionRmse} | ${rightManifest.summary.avgCpu} | ${rightManifest.summary.avgPredicted} | ${rightManifest.summary.avgBattery} | ${rightManifest.summary.minBattery} | ${rightManifest.summary.interventionCost || 0} |

## Delta Notes

- MAE delta (left - right): ${deltas.predictionMaeDelta}
- RMSE delta (left - right): ${deltas.predictionRmseDelta}
- Avg battery delta (left - right): ${deltas.avgBatteryDelta}
- Min battery delta (left - right): ${deltas.minBatteryDelta}
- Intervention cost delta (left - right): ${deltas.interventionCostDelta}

## Action Counts

- Left: ${JSON.stringify(leftManifest.summary.actionCounts)}
- Right: ${JSON.stringify(rightManifest.summary.actionCounts)}
`;
}

async function main() {
    const seed = String(process.env.RANDOM_SEED || "42");
    const ticks = String(getEnvNumber("MAX_TICKS", 120));
    const tickIntervalMs = String(getEnvNumber("TICK_INTERVAL_MS", 5000));
    const leftProfileName = process.env.LEFT_VARIANT || "main";
    const rightProfileName = process.env.RIGHT_VARIANT || "baseline";
    const leftProfile = VARIANT_PROFILES[leftProfileName];
    const rightProfile = VARIANT_PROFILES[rightProfileName];

    if (!leftProfile || !rightProfile) {
        throw new Error(
            `Unknown comparison profile. Available profiles: ${Object.keys(VARIANT_PROFILES).join(", ")}`
        );
    }

    const comparisonLabel = sanitizeLabel(
        process.env.COMPARISON_LABEL || `seed-${seed}_ticks-${ticks}_${leftProfileName}-vs-${rightProfileName}`
    );
    const comparisonDir = path.join(COMPARISONS_ROOT, comparisonLabel);
    ensureDirectory(comparisonDir);

    const leftRunLabel = `${comparisonLabel}-${leftProfileName}`;
    const rightRunLabel = `${comparisonLabel}-${rightProfileName}`;

    await runNodeScript(path.join("scripts", "run-artifact.js"), {
        RANDOM_SEED: seed,
        MAX_TICKS: ticks,
        TICK_INTERVAL_MS: tickIntervalMs,
        RUN_LABEL: leftRunLabel,
        RUN_VARIANT: leftProfile.runVariant,
        ...leftProfile.env
    });

    await runNodeScript(path.join("scripts", "run-artifact.js"), {
        RANDOM_SEED: seed,
        MAX_TICKS: ticks,
        TICK_INTERVAL_MS: tickIntervalMs,
        RUN_LABEL: rightRunLabel,
        RUN_VARIANT: rightProfile.runVariant,
        ...rightProfile.env
    });

    const leftManifest = readJson(
        path.join(PROJECT_ROOT, "artifacts", "runs", leftRunLabel, "manifest.json")
    );
    const rightManifest = readJson(
        path.join(PROJECT_ROOT, "artifacts", "runs", rightRunLabel, "manifest.json")
    );
    const deltas = buildComparison(leftManifest, rightManifest);

    const comparisonJson = {
        comparisonLabel,
        leftVariant: leftManifest.runVariant,
        rightVariant: rightManifest.runVariant,
        leftRun: leftManifest.runLabel,
        rightRun: rightManifest.runLabel,
        randomSeed: seed,
        maxTicks: Number(ticks),
        deltas
    };

    fs.writeFileSync(
        path.join(comparisonDir, "comparison.json"),
        JSON.stringify(comparisonJson, null, 2)
    );
    fs.writeFileSync(
        path.join(comparisonDir, "comparison.csv"),
        createComparisonCsv(leftManifest, rightManifest)
    );
    fs.writeFileSync(
        path.join(comparisonDir, "comparison.md"),
        createComparisonMarkdown(leftManifest, rightManifest, deltas)
    );

    console.log(`[comparison] Complete: ${path.relative(PROJECT_ROOT, comparisonDir)}`);
}

main().catch((error) => {
    console.error(`[comparison] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
