const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const COMPARISONS_ROOT = path.join(PROJECT_ROOT, "artifacts", "comparisons");
const CHILD_STDIO = process.env.QUIET_ARTIFACT === "true" ? "ignore" : "inherit";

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
    ma_dqn: {
        runVariant: "ma-dqn",
        env: {
            FORCE_FALLBACK_POLICY: "false",
            DISABLE_DQN_TRAINING: "false",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    },
    action_conditioned: {
        runVariant: "action-conditioned",
        env: {
            ACTION_CONDITIONED_PREDICTOR: "true",
            FORCE_FALLBACK_POLICY: "false",
            DISABLE_DQN_TRAINING: "false",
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
    },
    no_action: {
        runVariant: "no-action",
        env: {
            POLICY_PROFILE: "no_action",
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    },
    hpa_like: {
        runVariant: "hpa-like",
        env: {
            POLICY_PROFILE: "hpa_like",
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    },
    conservative_heuristic: {
        runVariant: "conservative-heuristic",
        env: {
            POLICY_PROFILE: "conservative_heuristic",
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    },
    oracle_predictor: {
        runVariant: "oracle-predictor",
        env: {
            POLICY_PROFILE: "conservative_heuristic",
            FORCE_ORACLE_PREDICTOR: "true",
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
            stdio: CHILD_STDIO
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
        batteryCriticalTicksDelta: round((leftSummary.batteryCriticalTicks || 0) - (rightSummary.batteryCriticalTicks || 0)),
        batteryDepletionTicksDelta: round((leftSummary.batteryDepletionTicks || 0) - (rightSummary.batteryDepletionTicks || 0)),
        thermalViolationTicksDelta: round((leftSummary.thermalViolationTicks || 0) - (rightSummary.thermalViolationTicks || 0)),
        loadViolationTicksDelta: round((leftSummary.loadViolationTicks || 0) - (rightSummary.loadViolationTicks || 0)),
        falseInterventionCountDelta: round((leftSummary.falseInterventionCount || 0) - (rightSummary.falseInterventionCount || 0)),
        safetyScoreDelta: round((leftSummary.safetyScore || 0) - (rightSummary.safetyScore || 0)),
        normalPeriodMaeDelta: nullableDelta(leftSummary.normalPeriodMae, rightSummary.normalPeriodMae),
        postActionPeriodMaeDelta: nullableDelta(leftSummary.postActionPeriodMae, rightSummary.postActionPeriodMae),
        postResizePeriodMaeDelta: nullableDelta(leftSummary.postResizePeriodMae, rightSummary.postResizePeriodMae),
        postMigratePeriodMaeDelta: nullableDelta(leftSummary.postMigratePeriodMae, rightSummary.postMigratePeriodMae),
        causalPredictionMaeDelta: nullableDelta(leftSummary.causalPredictionMae, rightSummary.causalPredictionMae),
        causalPredictionRmseDelta: nullableDelta(leftSummary.causalPredictionRmse, rightSummary.causalPredictionRmse),
        causalNormalPeriodMaeDelta: nullableDelta(leftSummary.causalNormalPeriodMae, rightSummary.causalNormalPeriodMae),
        causalPostActionPeriodMaeDelta: nullableDelta(leftSummary.causalPostActionPeriodMae, rightSummary.causalPostActionPeriodMae),
        interventionCostDelta: round((leftSummary.interventionCost || 0) - (rightSummary.interventionCost || 0)),
        disruptionCostDelta: round((leftSummary.disruptionCost || 0) - (rightSummary.disruptionCost || 0)),
        leftActionCounts: leftSummary.actionCounts || {},
        rightActionCounts: rightSummary.actionCounts || {}
    };
}

function round(value) {
    return Number(value.toFixed(4));
}

function nullableDelta(leftValue, rightValue) {
    if (leftValue === null || rightValue === null || leftValue === undefined || rightValue === undefined) {
        return null;
    }

    return round(Number(leftValue) - Number(rightValue));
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
        "batteryCriticalTicks",
        "batteryDepletionTicks",
        "firstLowBatteryTick",
        "firstBatteryDepletionTick",
        "avgTemp",
        "maxTemp",
        "thermalViolationTicks",
        "loadViolationTicks",
        "falseInterventionCount",
        "safetyScore",
        "normalPeriodCount",
        "normalPeriodMae",
        "postActionPeriodCount",
        "postActionPeriodMae",
        "postResizePeriodCount",
        "postResizePeriodMae",
        "postMigratePeriodCount",
        "postMigratePeriodMae",
        "ignoreCount",
        "resizeCount",
        "migrateCount",
        "interventionCost",
        "disruptionCost"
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
            summary.batteryCriticalTicks || 0,
            summary.batteryDepletionTicks || 0,
            summary.firstLowBatteryTick || "",
            summary.firstBatteryDepletionTick || "",
            summary.avgTemp || 0,
            summary.maxTemp || 0,
            summary.thermalViolationTicks || 0,
            summary.loadViolationTicks || 0,
            summary.falseInterventionCount || 0,
            summary.safetyScore || 0,
            summary.normalPeriodCount || 0,
            summary.normalPeriodMae ?? "",
            summary.postActionPeriodCount || 0,
            summary.postActionPeriodMae ?? "",
            summary.postResizePeriodCount || 0,
            summary.postResizePeriodMae ?? "",
            summary.postMigratePeriodCount || 0,
            summary.postMigratePeriodMae ?? "",
            actions.IGNORE || 0,
            actions.RESIZE || 0,
            actions.MIGRATE || 0,
            summary.interventionCost || 0,
            summary.disruptionCost || 0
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

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ${leftManifest.runVariant} | ${leftManifest.summary.predictionMae} | ${leftManifest.summary.predictionRmse} | ${leftManifest.summary.avgCpu} | ${leftManifest.summary.avgBattery} | ${leftManifest.summary.minBattery} | ${leftManifest.summary.batteryCriticalTicks || 0} | ${leftManifest.summary.thermalViolationTicks || 0} | ${leftManifest.summary.falseInterventionCount || 0} | ${leftManifest.summary.safetyScore || 0} | ${leftManifest.summary.interventionCost || 0} |
| ${rightManifest.runVariant} | ${rightManifest.summary.predictionMae} | ${rightManifest.summary.predictionRmse} | ${rightManifest.summary.avgCpu} | ${rightManifest.summary.avgBattery} | ${rightManifest.summary.minBattery} | ${rightManifest.summary.batteryCriticalTicks || 0} | ${rightManifest.summary.thermalViolationTicks || 0} | ${rightManifest.summary.falseInterventionCount || 0} | ${rightManifest.summary.safetyScore || 0} | ${rightManifest.summary.interventionCost || 0} |

## Delta Notes

- MAE delta (left - right): ${deltas.predictionMaeDelta}
- RMSE delta (left - right): ${deltas.predictionRmseDelta}
- Avg battery delta (left - right): ${deltas.avgBatteryDelta}
- Min battery delta (left - right): ${deltas.minBatteryDelta}
- Battery critical ticks delta (left - right): ${deltas.batteryCriticalTicksDelta}
- Thermal violation ticks delta (left - right): ${deltas.thermalViolationTicksDelta}
- False intervention delta (left - right): ${deltas.falseInterventionCountDelta}
- Safety score delta (left - right): ${deltas.safetyScoreDelta}
- Normal-period MAE delta (left - right): ${deltas.normalPeriodMaeDelta ?? "n/a"}
- Post-action MAE delta (left - right): ${deltas.postActionPeriodMaeDelta ?? "n/a"}
- Intervention cost delta (left - right): ${deltas.interventionCostDelta}
- Disruption cost delta (left - right): ${deltas.disruptionCostDelta}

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
