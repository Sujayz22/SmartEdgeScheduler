const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const COMPARISONS_ROOT = path.join(PROJECT_ROOT, "artifacts", "comparisons");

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
        const child = spawn("node", [path.join("scripts", "run-comparison.js")], {
            cwd: PROJECT_ROOT,
            env: {
                ...process.env,
                RANDOM_SEED: seed,
                MAX_TICKS: String(maxTicks),
                TICK_INTERVAL_MS: String(tickIntervalMs),
                COMPARISON_LABEL: `${label}-seed-${seed}`,
                LEFT_VARIANT: leftVariant,
                RIGHT_VARIANT: rightVariant
            },
            stdio: "inherit"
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
    if (values.length === 0) {
        return 0;
    }

    return Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(4));
}

function stddev(values) {
    if (values.length < 2) {
        return 0;
    }

    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
    return Number(Math.sqrt(variance).toFixed(4));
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

function buildAggregate(label, seeds, leftVariant, rightVariant, comparisons, leftManifests, rightManifests) {
    const leftMaeValues = leftManifests.map((manifest) => manifest.summary.predictionMae);
    const rightMaeValues = rightManifests.map((manifest) => manifest.summary.predictionMae);
    const leftRmseValues = leftManifests.map((manifest) => manifest.summary.predictionRmse);
    const rightRmseValues = rightManifests.map((manifest) => manifest.summary.predictionRmse);
    const maeDeltaValues = comparisons.map((comparison) => comparison.deltas.predictionMaeDelta);
    const rmseDeltaValues = comparisons.map((comparison) => comparison.deltas.predictionRmseDelta);

    const perSeed = seeds.map((seed, index) => ({
        seed,
        leftMae: leftManifests[index].summary.predictionMae,
        rightMae: rightManifests[index].summary.predictionMae,
        leftRmse: leftManifests[index].summary.predictionRmse,
        rightRmse: rightManifests[index].summary.predictionRmse,
        leftActions: leftManifests[index].summary.actionCounts || {},
        rightActions: rightManifests[index].summary.actionCounts || {},
        leftInterventionCost: leftManifests[index].summary.interventionCost || 0,
        rightInterventionCost: rightManifests[index].summary.interventionCost || 0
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
        meanLeftInterventionCost: average(leftManifests.map((m) => m.summary.interventionCost || 0)),
        meanRightInterventionCost: average(rightManifests.map((m) => m.summary.interventionCost || 0)),
        leftActionCounts: aggregateActionCounts(leftManifests),
        rightActionCounts: aggregateActionCounts(rightManifests)
    };
}

function createAggregateMarkdown(aggregate) {
    const perSeedRows = aggregate.perSeed
        .map((entry) => `| ${entry.seed} | ${entry.leftMae} | ${entry.rightMae} | ${entry.leftRmse} | ${entry.rightRmse} | ${entry.leftInterventionCost} | ${entry.rightInterventionCost} |`)
        .join("\n");

    return `# Multi-Seed Comparison

- Left variant: \`${aggregate.leftVariant}\`
- Right variant: \`${aggregate.rightVariant}\`
- Seeds: ${aggregate.seeds.join(", ")}

## Mean Metrics (± stddev)

| Variant | Mean MAE | Std MAE | Mean RMSE | Std RMSE |
| --- | ---: | ---: | ---: | ---: |
| ${aggregate.leftVariant} | ${aggregate.meanLeftMae} | ±${aggregate.stdLeftMae} | ${aggregate.meanLeftRmse} | ±${aggregate.stdLeftRmse} |
| ${aggregate.rightVariant} | ${aggregate.meanRightMae} | ±${aggregate.stdRightMae} | ${aggregate.meanRightRmse} | ±${aggregate.stdRightRmse} |

## Mean Delta

- MAE delta (left - right): ${aggregate.meanMaeDelta}
- RMSE delta (left - right): ${aggregate.meanRmseDelta}

## Per-Seed Breakdown

| Seed | ${aggregate.leftVariant} MAE | ${aggregate.rightVariant} MAE | ${aggregate.leftVariant} RMSE | ${aggregate.rightVariant} RMSE | ${aggregate.leftVariant} Cost | ${aggregate.rightVariant} Cost |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
${perSeedRows}

## Mean Intervention Cost

| Variant | Mean Cost |
| --- | ---: |
| ${aggregate.leftVariant} | ${aggregate.meanLeftInterventionCost} |
| ${aggregate.rightVariant} | ${aggregate.meanRightInterventionCost} |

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
        const comparison = readJson(
            path.join(COMPARISONS_ROOT, seedLabel, "comparison.json")
        );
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

    console.log(`[multi-seed] Complete: ${path.relative(PROJECT_ROOT, outputDir)}`);
}

main().catch((error) => {
    console.error(`[multi-seed] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
