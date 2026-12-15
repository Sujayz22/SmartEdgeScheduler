const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const COMPARISONS_ROOT = path.join(PROJECT_ROOT, "artifacts", "comparisons");
const DEFAULT_SEEDS = "7,21,42,84,1337";
const DEFAULT_VARIANTS = "baseline,no_action,hpa_like,conservative_heuristic,oracle_predictor";
const CHILD_STDIO = process.env.QUIET_ARTIFACT === "true" ? "ignore" : "inherit";

function ensureDirectory(directoryPath) {
    fs.mkdirSync(directoryPath, { recursive: true });
}

function sanitizeLabel(value, fallback) {
    return String(value || fallback)
        .trim()
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "") || fallback;
}

function parseList(value, fallback) {
    return String(value || fallback)
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);
}

function runMultiSeedComparison({ label, seeds, maxTicks, tickIntervalMs, leftVariant, rightVariant }) {
    return new Promise((resolve, reject) => {
        const child = spawn("node", [path.join("scripts", "run-multi-seed-report.js")], {
            cwd: PROJECT_ROOT,
            env: {
                ...process.env,
                SEEDS: seeds.join(","),
                MAX_TICKS: String(maxTicks),
                TICK_INTERVAL_MS: String(tickIntervalMs),
                COMPARISON_LABEL: label,
                LEFT_VARIANT: leftVariant,
                RIGHT_VARIANT: rightVariant
            },
            stdio: CHILD_STDIO
        });

        child.on("error", reject);
        child.on("exit", (code) => {
            if (code === 0) {
                resolve();
                return;
            }

            reject(new Error(`${leftVariant} vs ${rightVariant} exited with code ${code}`));
        });
    });
}

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function createIndexMarkdown({ matrixLabel, leftVariant, variants, seeds, maxTicks, tickIntervalMs, rows }) {
    const tableRows = rows
        .map((row) => `| ${row.rightVariant} | [aggregate.md](${row.aggregatePath}) | ${row.meanMaeDelta} | ${row.meanRmseDelta} | ${row.costDelta} | ${row.safetyDelta} | ${row.falseInterventionDelta} |`)
        .join("\n");

    return `# Baseline Matrix

- Matrix label: \`${matrixLabel}\`
- Left variant: \`${leftVariant}\`
- Right variants: \`${variants.join(", ")}\`
- Seeds: \`${seeds.join(", ")}\`
- Tick budget: \`${maxTicks}\`
- Tick interval: \`${tickIntervalMs} ms\`

Negative MAE/RMSE/cost deltas favor the left variant. Positive safety-score delta favors the left variant.

| Right Variant | Report | MAE Delta | RMSE Delta | Cost Delta | Safety Delta | False Intervention Delta |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
${tableRows}
`;
}

async function main() {
    const matrixLabel = sanitizeLabel(process.env.MATRIX_LABEL, "baseline-matrix");
    const leftVariant = process.env.LEFT_VARIANT || "main";
    const variants = parseList(process.env.BASELINE_VARIANTS, DEFAULT_VARIANTS);
    const seeds = parseList(process.env.SEEDS, DEFAULT_SEEDS);
    const maxTicks = Number(process.env.MAX_TICKS || 200);
    const tickIntervalMs = Number(process.env.TICK_INTERVAL_MS || 10);
    const matrixDir = path.join(COMPARISONS_ROOT, matrixLabel);
    ensureDirectory(matrixDir);

    const rows = [];

    for (const rightVariant of variants) {
        const comparisonLabel = sanitizeLabel(`${matrixLabel}-${leftVariant}-vs-${rightVariant}`, matrixLabel);
        await runMultiSeedComparison({
            label: comparisonLabel,
            seeds,
            maxTicks,
            tickIntervalMs,
            leftVariant,
            rightVariant
        });

        const aggregate = readJson(path.join(COMPARISONS_ROOT, comparisonLabel, "aggregate.json"));
        const aggregatePath = path
            .relative(matrixDir, path.join(COMPARISONS_ROOT, comparisonLabel, "aggregate.md"))
            .replace(/\\/g, "/");
        rows.push({
            rightVariant,
            aggregatePath,
            meanMaeDelta: aggregate.meanMaeDelta,
            meanRmseDelta: aggregate.meanRmseDelta,
            costDelta: Number((aggregate.meanLeftInterventionCost - aggregate.meanRightInterventionCost).toFixed(4)),
            safetyDelta: Number((aggregate.meanLeftSafetyScore - aggregate.meanRightSafetyScore).toFixed(4)),
            falseInterventionDelta: Number((aggregate.meanLeftFalseInterventionCount - aggregate.meanRightFalseInterventionCount).toFixed(4))
        });
    }

    fs.writeFileSync(
        path.join(matrixDir, "baseline-matrix.md"),
        createIndexMarkdown({
            matrixLabel,
            leftVariant,
            variants,
            seeds,
            maxTicks,
            tickIntervalMs,
            rows
        })
    );
    fs.writeFileSync(path.join(matrixDir, "baseline-matrix.json"), JSON.stringify({
        matrixLabel,
        leftVariant,
        variants,
        seeds,
        maxTicks,
        tickIntervalMs,
        rows
    }, null, 2));

    console.log(`[baseline-matrix] Complete: ${path.relative(PROJECT_ROOT, matrixDir)}`);
}

main().catch((error) => {
    console.error(`[baseline-matrix] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
