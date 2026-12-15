const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const COMPARISONS_ROOT = path.join(PROJECT_ROOT, "artifacts", "comparisons");
const CHILD_STDIO = process.env.QUIET_ARTIFACT === "true" ? "ignore" : "inherit";

function ensureDirectory(directoryPath) {
    fs.mkdirSync(directoryPath, { recursive: true });
}

function sanitizeLabel(value) {
    return String(value)
        .trim()
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "multi-seed";
}

function parseSeeds() {
    const raw = process.env.SEEDS || "7,21,42,84,1337";
    return raw
        .split(",")
        .map((seed) => seed.trim())
        .filter(Boolean);
}

function runComparisonForSeed(seed, label, tickIntervalMs, maxTicks, leftVariant, rightVariant) {
    return new Promise((resolve, reject) => {
        const traceDirectory = process.env.EXOGENOUS_TRACE_DIR;
        const workloadProfile = process.env.SIMULATOR_WORKLOAD_PROFILE || "normal";
        const tracePath = traceDirectory
            ? path.resolve(traceDirectory, `seed-${seed}-${workloadProfile}.csv`)
            : "";
        if (tracePath && !fs.existsSync(tracePath)) {
            reject(new Error(`Missing exogenous trace for seed ${seed}: ${tracePath}`));
            return;
        }
        const child = spawn("node", [path.join("scripts", "run-comparison.js")], {
            cwd: PROJECT_ROOT,
            env: {
                ...process.env,
                RANDOM_SEED: seed,
                MAX_TICKS: String(maxTicks),
                TICK_INTERVAL_MS: String(tickIntervalMs),
                COMPARISON_LABEL: `${label}-seed-${seed}`,
                LEFT_VARIANT: leftVariant,
                RIGHT_VARIANT: rightVariant,
                ...(tracePath ? { SIMULATOR_TRACE_PATH: tracePath } : {})
            },
            stdio: CHILD_STDIO
        });

        child.on("error", reject);
        child.on("exit", (code) => {
            if (code === 0) {
                resolve();
                return;
            }

            reject(new Error(`seed ${seed} comparison exited with code ${code}`));
        });
    });
}

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function average(values) {
    const finiteValues = values.filter((value) => Number.isFinite(value));
    if (finiteValues.length === 0) {
        return 0;
    }

    return Number((finiteValues.reduce((sum, value) => sum + value, 0) / finiteValues.length).toFixed(4));
}

function averageNullable(values) {
    const finiteValues = values.filter((value) => Number.isFinite(value));
    if (finiteValues.length === 0) {
        return null;
    }

    return Number((finiteValues.reduce((sum, value) => sum + value, 0) / finiteValues.length).toFixed(4));
}

function stddev(values) {
    const finiteValues = values.filter((value) => Number.isFinite(value));
    if (finiteValues.length < 2) {
        return 0;
    }

    const mean = finiteValues.reduce((sum, value) => sum + value, 0) / finiteValues.length;
    const variance =
        finiteValues.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (finiteValues.length - 1);
    return Number(Math.sqrt(variance).toFixed(4));
}

function countWins(leftValues, rightValues) {
    let leftWins = 0;
    let rightWins = 0;
    let ties = 0;

    for (let index = 0; index < Math.min(leftValues.length, rightValues.length); index += 1) {
        if (leftValues[index] < rightValues[index]) {
            leftWins += 1;
        } else if (leftValues[index] > rightValues[index]) {
            rightWins += 1;
        } else {
            ties += 1;
        }
    }

    return { leftWins, rightWins, ties };
}

function aggregateActionCounts(manifests) {
    const totals = { IGNORE: 0, RESIZE: 0, MIGRATE: 0 };

    for (const manifest of manifests) {
        const actionCounts = manifest.summary?.actionCounts || {};
        for (const key of Object.keys(totals)) {
            totals[key] += Number(actionCounts[key] || 0);
        }
    }

    return {
        IGNORE: average(manifests.map((manifest) => Number(manifest.summary?.actionCounts?.IGNORE || 0))),
        RESIZE: average(manifests.map((manifest) => Number(manifest.summary?.actionCounts?.RESIZE || 0))),
        MIGRATE: average(manifests.map((manifest) => Number(manifest.summary?.actionCounts?.MIGRATE || 0))),
        totals
    };
}

function getNullableSummaryValue(manifest, key) {
    const value = manifest.summary?.[key];
    return value === null || value === undefined ? null : Number(value);
}

function buildAggregate(label, seeds, leftVariant, rightVariant, comparisons, leftManifests, rightManifests) {
    const leftMaeValues = leftManifests.map((manifest) => manifest.summary.predictionMae);
    const rightMaeValues = rightManifests.map((manifest) => manifest.summary.predictionMae);
    const leftRmseValues = leftManifests.map((manifest) => manifest.summary.predictionRmse);
    const rightRmseValues = rightManifests.map((manifest) => manifest.summary.predictionRmse);
    const maeDeltaValues = comparisons.map((comparison) => comparison.deltas.predictionMaeDelta);
    const rmseDeltaValues = comparisons.map((comparison) => comparison.deltas.predictionRmseDelta);
    const leftCostValues = leftManifests.map((manifest) => Number(manifest.summary.interventionCost || 0));
    const rightCostValues = rightManifests.map((manifest) => Number(manifest.summary.interventionCost || 0));
    const leftDisruptionValues = leftManifests.map((manifest) => Number(manifest.summary.disruptionCost || 0));
    const rightDisruptionValues = rightManifests.map((manifest) => Number(manifest.summary.disruptionCost || 0));
    const leftSafetyValues = leftManifests.map((manifest) => Number(manifest.summary.safetyScore || 0));
    const rightSafetyValues = rightManifests.map((manifest) => Number(manifest.summary.safetyScore || 0));
    const leftBatteryCriticalValues = leftManifests.map((manifest) => Number(manifest.summary.batteryCriticalTicks || 0));
    const rightBatteryCriticalValues = rightManifests.map((manifest) => Number(manifest.summary.batteryCriticalTicks || 0));
    const leftBatteryDepletionValues = leftManifests.map((manifest) => Number(manifest.summary.batteryDepletionTicks || 0));
    const rightBatteryDepletionValues = rightManifests.map((manifest) => Number(manifest.summary.batteryDepletionTicks || 0));
    const leftThermalValues = leftManifests.map((manifest) => Number(manifest.summary.thermalViolationTicks || 0));
    const rightThermalValues = rightManifests.map((manifest) => Number(manifest.summary.thermalViolationTicks || 0));
    const leftFalseInterventionValues = leftManifests.map((manifest) => Number(manifest.summary.falseInterventionCount || 0));
    const rightFalseInterventionValues = rightManifests.map((manifest) => Number(manifest.summary.falseInterventionCount || 0));
    const leftNormalMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "normalPeriodMae"));
    const rightNormalMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "normalPeriodMae"));
    const leftPostActionMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "postActionPeriodMae"));
    const rightPostActionMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "postActionPeriodMae"));
    const leftPostResizeMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "postResizePeriodMae"));
    const rightPostResizeMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "postResizePeriodMae"));
    const leftPostMigrateMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "postMigratePeriodMae"));
    const rightPostMigrateMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "postMigratePeriodMae"));
    const leftCausalMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "causalPredictionMae"));
    const rightCausalMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "causalPredictionMae"));
    const leftCausalRmseValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "causalPredictionRmse"));
    const rightCausalRmseValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "causalPredictionRmse"));
    const leftCausalNormalMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "causalNormalPeriodMae"));
    const rightCausalNormalMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "causalNormalPeriodMae"));
    const leftCausalPostActionMaeValues = leftManifests.map((manifest) => getNullableSummaryValue(manifest, "causalPostActionPeriodMae"));
    const rightCausalPostActionMaeValues = rightManifests.map((manifest) => getNullableSummaryValue(manifest, "causalPostActionPeriodMae"));

    const perSeed = seeds.map((seed, index) => ({
        seed,
        leftMae: leftManifests[index].summary.predictionMae,
        rightMae: rightManifests[index].summary.predictionMae,
        leftRmse: leftManifests[index].summary.predictionRmse,
        rightRmse: rightManifests[index].summary.predictionRmse,
        leftMinBattery: leftManifests[index].summary.minBattery,
        rightMinBattery: rightManifests[index].summary.minBattery,
        leftBatteryCriticalTicks: leftManifests[index].summary.batteryCriticalTicks || 0,
        rightBatteryCriticalTicks: rightManifests[index].summary.batteryCriticalTicks || 0,
        leftBatteryDepletionTicks: leftManifests[index].summary.batteryDepletionTicks || 0,
        rightBatteryDepletionTicks: rightManifests[index].summary.batteryDepletionTicks || 0,
        leftThermalViolationTicks: leftManifests[index].summary.thermalViolationTicks || 0,
        rightThermalViolationTicks: rightManifests[index].summary.thermalViolationTicks || 0,
        leftFalseInterventionCount: leftManifests[index].summary.falseInterventionCount || 0,
        rightFalseInterventionCount: rightManifests[index].summary.falseInterventionCount || 0,
        leftSafetyScore: leftManifests[index].summary.safetyScore || 0,
        rightSafetyScore: rightManifests[index].summary.safetyScore || 0,
        leftNormalPeriodMae: leftManifests[index].summary.normalPeriodMae,
        rightNormalPeriodMae: rightManifests[index].summary.normalPeriodMae,
        leftPostActionPeriodMae: leftManifests[index].summary.postActionPeriodMae,
        rightPostActionPeriodMae: rightManifests[index].summary.postActionPeriodMae,
        leftPostActionPeriodCount: leftManifests[index].summary.postActionPeriodCount || 0,
        rightPostActionPeriodCount: rightManifests[index].summary.postActionPeriodCount || 0,
        leftActions: leftManifests[index].summary.actionCounts || {},
        rightActions: rightManifests[index].summary.actionCounts || {},
        leftInterventionCost: leftManifests[index].summary.interventionCost || 0,
        rightInterventionCost: rightManifests[index].summary.interventionCost || 0,
        leftDisruptionCost: leftManifests[index].summary.disruptionCost || 0,
        rightDisruptionCost: rightManifests[index].summary.disruptionCost || 0,
        leftCausalMae: leftManifests[index].summary.causalPredictionMae ?? null,
        rightCausalMae: rightManifests[index].summary.causalPredictionMae ?? null,
        leftCausalRmse: leftManifests[index].summary.causalPredictionRmse ?? null,
        rightCausalRmse: rightManifests[index].summary.causalPredictionRmse ?? null,
        leftCausalNormalPeriodMae: leftManifests[index].summary.causalNormalPeriodMae ?? null,
        rightCausalNormalPeriodMae: rightManifests[index].summary.causalNormalPeriodMae ?? null,
        leftCausalPostActionPeriodMae: leftManifests[index].summary.causalPostActionPeriodMae ?? null,
        rightCausalPostActionPeriodMae: rightManifests[index].summary.causalPostActionPeriodMae ?? null
    }));

    return {
        comparisonLabel: label,
        leftVariant,
        rightVariant,
        seeds,
        perSeed,
        meanLeftMae: average(leftMaeValues),
        meanRightMae: average(rightMaeValues),
        stdLeftMae: stddev(leftMaeValues),
        stdRightMae: stddev(rightMaeValues),
        meanMaeDelta: average(maeDeltaValues),
        meanLeftRmse: average(leftRmseValues),
        meanRightRmse: average(rightRmseValues),
        stdLeftRmse: stddev(leftRmseValues),
        stdRightRmse: stddev(rightRmseValues),
        meanRmseDelta: average(rmseDeltaValues),
        meanLeftInterventionCost: average(leftCostValues),
        meanRightInterventionCost: average(rightCostValues),
        stdLeftInterventionCost: stddev(leftCostValues),
        stdRightInterventionCost: stddev(rightCostValues),
        meanLeftDisruptionCost: average(leftDisruptionValues),
        meanRightDisruptionCost: average(rightDisruptionValues),
        stdLeftDisruptionCost: stddev(leftDisruptionValues),
        stdRightDisruptionCost: stddev(rightDisruptionValues),
        meanLeftSafetyScore: average(leftSafetyValues),
        meanRightSafetyScore: average(rightSafetyValues),
        meanLeftBatteryCriticalTicks: average(leftBatteryCriticalValues),
        meanRightBatteryCriticalTicks: average(rightBatteryCriticalValues),
        meanLeftBatteryDepletionTicks: average(leftBatteryDepletionValues),
        meanRightBatteryDepletionTicks: average(rightBatteryDepletionValues),
        meanLeftThermalViolationTicks: average(leftThermalValues),
        meanRightThermalViolationTicks: average(rightThermalValues),
        meanLeftFalseInterventionCount: average(leftFalseInterventionValues),
        meanRightFalseInterventionCount: average(rightFalseInterventionValues),
        meanLeftNormalPeriodMae: averageNullable(leftNormalMaeValues),
        meanRightNormalPeriodMae: averageNullable(rightNormalMaeValues),
        meanLeftPostActionPeriodMae: averageNullable(leftPostActionMaeValues),
        meanRightPostActionPeriodMae: averageNullable(rightPostActionMaeValues),
        meanLeftPostResizePeriodMae: averageNullable(leftPostResizeMaeValues),
        meanRightPostResizePeriodMae: averageNullable(rightPostResizeMaeValues),
        meanLeftPostMigratePeriodMae: averageNullable(leftPostMigrateMaeValues),
        meanRightPostMigratePeriodMae: averageNullable(rightPostMigrateMaeValues),
        meanLeftCausalMae: averageNullable(leftCausalMaeValues),
        meanRightCausalMae: averageNullable(rightCausalMaeValues),
        stdLeftCausalMae: stddev(leftCausalMaeValues),
        stdRightCausalMae: stddev(rightCausalMaeValues),
        meanLeftCausalRmse: averageNullable(leftCausalRmseValues),
        meanRightCausalRmse: averageNullable(rightCausalRmseValues),
        stdLeftCausalRmse: stddev(leftCausalRmseValues),
        stdRightCausalRmse: stddev(rightCausalRmseValues),
        meanLeftCausalNormalPeriodMae: averageNullable(leftCausalNormalMaeValues),
        meanRightCausalNormalPeriodMae: averageNullable(rightCausalNormalMaeValues),
        meanLeftCausalPostActionPeriodMae: averageNullable(leftCausalPostActionMaeValues),
        meanRightCausalPostActionPeriodMae: averageNullable(rightCausalPostActionMaeValues),
        causalMaeWins: countWins(leftCausalMaeValues, rightCausalMaeValues),
        causalRmseWins: countWins(leftCausalRmseValues, rightCausalRmseValues),
        maeWins: countWins(leftMaeValues, rightMaeValues),
        rmseWins: countWins(leftRmseValues, rightRmseValues),
        leftActionCounts: aggregateActionCounts(leftManifests),
        rightActionCounts: aggregateActionCounts(rightManifests),
        postActionObservationCounts: {
            left: leftManifests.reduce((sum, manifest) => sum + Number(manifest.summary.postActionPeriodCount || 0), 0),
            right: rightManifests.reduce((sum, manifest) => sum + Number(manifest.summary.postActionPeriodCount || 0), 0)
        }
    };
}

function createAggregateMarkdown(aggregate) {
    const displayOptional = (value) => value === null || value === undefined ? "n/a" : value;
    const perSeedRows = aggregate.perSeed
        .map((entry) => `| ${entry.seed} | ${entry.leftMae} | ${entry.rightMae} | ${entry.leftRmse} | ${entry.rightRmse} | ${entry.leftInterventionCost} | ${entry.rightInterventionCost} |`)
        .join("\n");

    return `# Multi-Seed Comparison

- Left variant: \`${aggregate.leftVariant}\`
- Right variant: \`${aggregate.rightVariant}\`
- Seeds: ${aggregate.seeds.join(", ")}

## Mean Metrics (+/- stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| ${aggregate.leftVariant} | ${aggregate.meanLeftMae} | +/-${aggregate.stdLeftMae} | ${aggregate.meanLeftRmse} | +/-${aggregate.stdLeftRmse} |
| ${aggregate.rightVariant} | ${aggregate.meanRightMae} | +/-${aggregate.stdRightMae} | ${aggregate.meanRightRmse} | +/-${aggregate.stdRightRmse} |

## Mean Delta

- MAE delta (left - right): ${aggregate.meanMaeDelta}
- RMSE delta (left - right): ${aggregate.meanRmseDelta}
- MAE seed wins: ${aggregate.leftVariant}=${aggregate.maeWins.leftWins}, ${aggregate.rightVariant}=${aggregate.maeWins.rightWins}, ties=${aggregate.maeWins.ties}
- RMSE seed wins: ${aggregate.leftVariant}=${aggregate.rmseWins.leftWins}, ${aggregate.rightVariant}=${aggregate.rmseWins.rightWins}, ties=${aggregate.rmseWins.ties}

## Per-Seed Breakdown

| Seed | ${aggregate.leftVariant} MAE | ${aggregate.rightVariant} MAE | ${aggregate.leftVariant} RMSE | ${aggregate.rightVariant} RMSE | ${aggregate.leftVariant} Cost | ${aggregate.rightVariant} Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${perSeedRows}

## Mean Intervention Cost

| Variant | Mean Cost | Std Cost | Mean Disruption Cost |
| --- | ---: | ---: | ---: |
| ${aggregate.leftVariant} | ${aggregate.meanLeftInterventionCost} | +/-${aggregate.stdLeftInterventionCost} | ${aggregate.meanLeftDisruptionCost} |
| ${aggregate.rightVariant} | ${aggregate.meanRightInterventionCost} | +/-${aggregate.stdRightInterventionCost} | ${aggregate.meanRightDisruptionCost} |

## Safety Metrics

| Variant | Mean Safety Score | Battery Critical Ticks | Battery Depletion Ticks | Thermal Violations | False Interventions |
| --- | ---: | ---: | ---: | ---: | ---: |
| ${aggregate.leftVariant} | ${aggregate.meanLeftSafetyScore} | ${aggregate.meanLeftBatteryCriticalTicks} | ${aggregate.meanLeftBatteryDepletionTicks} | ${aggregate.meanLeftThermalViolationTicks} | ${aggregate.meanLeftFalseInterventionCount} |
| ${aggregate.rightVariant} | ${aggregate.meanRightSafetyScore} | ${aggregate.meanRightBatteryCriticalTicks} | ${aggregate.meanRightBatteryDepletionTicks} | ${aggregate.meanRightThermalViolationTicks} | ${aggregate.meanRightFalseInterventionCount} |

## Action-Aware Prediction Error

| Variant | Normal-Period MAE | Post-Action MAE | Post-Resize MAE | Post-Migrate MAE |
| --- | ---: | ---: | ---: | ---: |
| ${aggregate.leftVariant} | ${displayOptional(aggregate.meanLeftNormalPeriodMae)} | ${displayOptional(aggregate.meanLeftPostActionPeriodMae)} (n=${aggregate.postActionObservationCounts.left}) | ${displayOptional(aggregate.meanLeftPostResizePeriodMae)} | ${displayOptional(aggregate.meanLeftPostMigratePeriodMae)} |
| ${aggregate.rightVariant} | ${displayOptional(aggregate.meanRightNormalPeriodMae)} | ${displayOptional(aggregate.meanRightPostActionPeriodMae)} (n=${aggregate.postActionObservationCounts.right}) | ${displayOptional(aggregate.meanRightPostResizePeriodMae)} | ${displayOptional(aggregate.meanRightPostMigratePeriodMae)} |

## Strictly Causal 1-Step-Ahead Prediction Error

| Variant | Causal MAE (+/- SD) | Causal RMSE (+/- SD) | Causal Normal MAE | Causal Post-Action MAE | Causal MAE Wins |
| --- | ---: | ---: | ---: | ---: | ---: |
| ${aggregate.leftVariant} | ${displayOptional(aggregate.meanLeftCausalMae)} (+/-${aggregate.stdLeftCausalMae}) | ${displayOptional(aggregate.meanLeftCausalRmse)} (+/-${aggregate.stdLeftCausalRmse}) | ${displayOptional(aggregate.meanLeftCausalNormalPeriodMae)} | ${displayOptional(aggregate.meanLeftCausalPostActionPeriodMae)} | ${aggregate.causalMaeWins.leftWins}/${aggregate.seeds.length} |
| ${aggregate.rightVariant} | ${displayOptional(aggregate.meanRightCausalMae)} (+/-${aggregate.stdRightCausalMae}) | ${displayOptional(aggregate.meanRightCausalRmse)} (+/-${aggregate.stdRightCausalRmse}) | ${displayOptional(aggregate.meanRightCausalNormalPeriodMae)} | ${displayOptional(aggregate.meanRightCausalPostActionPeriodMae)} | ${aggregate.causalMaeWins.rightWins}/${aggregate.seeds.length} |

## Mean Action Counts Per Run

- ${aggregate.leftVariant}: ${JSON.stringify(aggregate.leftActionCounts)}
- ${aggregate.rightVariant}: ${JSON.stringify(aggregate.rightActionCounts)}
`;
}

async function main() {
    const seeds = parseSeeds();
    const maxTicks = Number(process.env.MAX_TICKS || 120);
    const tickIntervalMs = Number(process.env.TICK_INTERVAL_MS || 10);
    const leftVariant = process.env.LEFT_VARIANT || "main";
    const rightVariant = process.env.RIGHT_VARIANT || "baseline";
    const label = sanitizeLabel(
        process.env.COMPARISON_LABEL || `multi-seed_${leftVariant}-vs-${rightVariant}`
    );
    const outputDir = path.join(COMPARISONS_ROOT, label);
    ensureDirectory(outputDir);

    for (const seed of seeds) {
        await runComparisonForSeed(seed, label, tickIntervalMs, maxTicks, leftVariant, rightVariant);
    }

    const comparisons = [];
    const leftManifests = [];
    const rightManifests = [];

    for (const seed of seeds) {
        const seedLabel = `${label}-seed-${seed}`;
        const comparison = readJson(path.join(COMPARISONS_ROOT, seedLabel, "comparison.json"));
        const leftManifest = readJson(
            path.join(PROJECT_ROOT, "artifacts", "runs", comparison.leftRun, "manifest.json")
        );
        const rightManifest = readJson(
            path.join(PROJECT_ROOT, "artifacts", "runs", comparison.rightRun, "manifest.json")
        );

        comparisons.push(comparison);
        leftManifests.push(leftManifest);
        rightManifests.push(rightManifest);
    }

    const aggregate = buildAggregate(label, seeds, leftVariant, rightVariant, comparisons, leftManifests, rightManifests);
    fs.writeFileSync(path.join(outputDir, "aggregate.json"), JSON.stringify(aggregate, null, 2));
    fs.writeFileSync(path.join(outputDir, "aggregate.md"), createAggregateMarkdown(aggregate));

    console.log(`[multi-seed-report] Complete: ${path.relative(PROJECT_ROOT, outputDir)}`);
}

main().catch((error) => {
    console.error(`[multi-seed-report] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
