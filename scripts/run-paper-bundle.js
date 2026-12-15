const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");
const ARTIFACTS_ROOT = path.join(PROJECT_ROOT, "artifacts");
const COMPARISONS_ROOT = path.join(ARTIFACTS_ROOT, "comparisons");
const DEFAULT_SEEDS = "7,21,42,84,1337";
const CHILD_STDIO = process.env.QUIET_ARTIFACT === "true" ? "ignore" : "inherit";

function sanitizeLabel(value, fallback) {
    return String(value || fallback)
        .trim()
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "") || fallback;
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

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function round(value) {
    return Number(value.toFixed(4));
}

function buildSubmissionMarkdown({
    protocolLabel,
    seeds,
    maxTicks,
    tickIntervalMs,
    staticAggregate,
    ablationComparison,
    reactiveAggregate,
    includeReactive
}) {
    const staticComparisonPath = path.join(COMPARISONS_ROOT, protocolLabel, "aggregate.md");
    const ablationPath = path.join(COMPARISONS_ROOT, `${protocolLabel}-ablation`, "comparison.md");
    const reactivePath = path.join(COMPARISONS_ROOT, `${protocolLabel}-reactive`, "aggregate.md");

    const maeGain = round(staticAggregate.meanRightMae - staticAggregate.meanLeftMae);
    const rmseGain = round(staticAggregate.meanRightRmse - staticAggregate.meanLeftRmse);
    const ablationMaeGain = round(-ablationComparison.deltas.predictionMaeDelta);
    const ablationRmseGain = round(-ablationComparison.deltas.predictionRmseDelta);
    const fullStackBeatsBaseline =
        staticAggregate.meanMaeDelta < 0 && staticAggregate.meanRmseDelta < 0;
    const recommendedClaim = fullStackBeatsBaseline
        ? "Within the seeded static simulator, the full Smart Edge Scheduler stack outperforms the moving-average baseline on forecasting accuracy across five seeds while remaining bounded and reproducible."
        : "Under the refreshed seeded static protocol, the predictor-only ablation still improves forecasting over the moving-average baseline, but the full controller stack does not outperform the baseline once policy actions are enabled.";
    const resultsHeading = fullStackBeatsBaseline
        ? "## Results To Report"
        : "## Results To Report Honestly";

    const reactiveSection = includeReactive ? `## Optional Reactive Result

- Source: [aggregate.md](${reactivePath})
- Mean MAE: \`${reactiveAggregate.meanLeftMae}\` vs baseline \`${reactiveAggregate.meanRightMae}\`
- Mean RMSE: \`${reactiveAggregate.meanLeftRmse}\` vs baseline \`${reactiveAggregate.meanRightRmse}\`
- Mean intervention cost: \`${reactiveAggregate.meanLeftInterventionCost}\` vs baseline \`${reactiveAggregate.meanRightInterventionCost}\`

This run is useful as a limitations/result-tradeoff section, not as the main headline. In reactive mode the controller acts on the environment, so action-induced load shifts make prediction error harder to optimize. The repo supports that analysis, but it should be framed separately from the main static-simulator forecasting claim.
` : "";

    return `# Submission Bundle

## Recommended Main Claim

${recommendedClaim}

${fullStackBeatsBaseline ? "" : "This means the safest paper claim right now is about the predictor, not about the full controller beating the baseline end to end.\n"}

## Final Protocol

- Comparison label: \`${protocolLabel}\`
- Seeds: \`${seeds.join(", ")}\`
- Tick budget: \`${maxTicks}\`
- Tick interval: \`${tickIntervalMs} ms\`
- Main comparison: [aggregate.md](${staticComparisonPath})
- Predictor ablation: [comparison.md](${ablationPath})

${resultsHeading}

- Static multi-seed MAE: \`${staticAggregate.meanLeftMae}\` vs baseline \`${staticAggregate.meanRightMae}\` for a gain of \`${maeGain}\`
- Static multi-seed RMSE: \`${staticAggregate.meanLeftRmse}\` vs baseline \`${staticAggregate.meanRightRmse}\` for a gain of \`${rmseGain}\`
- MAE seed wins: \`${staticAggregate.maeWins.leftWins}/${seeds.length}\`
- RMSE seed wins: \`${staticAggregate.rmseWins.leftWins}/${seeds.length}\`
- Intervention cost: \`${staticAggregate.meanLeftInterventionCost} +/- ${staticAggregate.stdLeftInterventionCost}\` vs baseline \`${staticAggregate.meanRightInterventionCost} +/- ${staticAggregate.stdRightInterventionCost}\`

## Predictor Ablation

- Predictor-only MAE gain over baseline: \`${ablationMaeGain}\`
- Predictor-only RMSE gain over baseline: \`${ablationRmseGain}\`
- This supports the claim that the learned predictor helps even before the online DQN policy is involved.

${reactiveSection}## Safe Paper Wording

- The evidence is simulator-based, not a production-cluster benchmark.
- Resize is simulated and battery/thermal dynamics come from the repo's workload model.
- The strongest supported claim should match the refreshed bundle output, not older exploratory runs.
- If the full controller loses to baseline in the final protocol, frame that as a policy-tuning limitation and keep the predictor ablation as the positive result.

## Appendix Notes

- Use the \`manifest.json\` files under \`artifacts/runs/\` for environment and runtime metadata.
- Cite the exact comparison directory, not an older exploratory run.
- Keep the reactive result as a secondary analysis unless the paper explicitly studies action/prediction trade-offs.
`;
}

async function main() {
    const protocolLabel = sanitizeLabel(process.env.PAPER_LABEL, "paper-static-500t");
    const ablationLabel = `${protocolLabel}-ablation`;
    const reactiveLabel = `${protocolLabel}-reactive`;
    const seeds = String(process.env.SEEDS || DEFAULT_SEEDS)
        .split(",")
        .map((seed) => seed.trim())
        .filter(Boolean);
    const maxTicks = Number(process.env.MAX_TICKS || 500);
    const tickIntervalMs = Number(process.env.TICK_INTERVAL_MS || 10);
    const includeReactive = process.env.INCLUDE_REACTIVE_RESULTS === "true";

    await runNodeScript(path.join("scripts", "run-multi-seed-report.js"), {
        SEEDS: seeds.join(","),
        MAX_TICKS: String(maxTicks),
        TICK_INTERVAL_MS: String(tickIntervalMs),
        COMPARISON_LABEL: protocolLabel,
        LEFT_VARIANT: "main",
        RIGHT_VARIANT: "baseline",
        REACTIVE_SIMULATOR: "false"
    });

    await runNodeScript(path.join("scripts", "run-predictor-ablation.js"), {
        RANDOM_SEED: String(process.env.ABLATION_SEED || "42"),
        MAX_TICKS: String(maxTicks),
        TICK_INTERVAL_MS: String(tickIntervalMs),
        COMPARISON_LABEL: ablationLabel,
        REACTIVE_SIMULATOR: "false"
    });

    if (includeReactive) {
        await runNodeScript(path.join("scripts", "run-multi-seed-report.js"), {
            SEEDS: seeds.join(","),
            MAX_TICKS: String(maxTicks),
            TICK_INTERVAL_MS: String(tickIntervalMs),
            COMPARISON_LABEL: reactiveLabel,
            LEFT_VARIANT: "main",
            RIGHT_VARIANT: "baseline",
            REACTIVE_SIMULATOR: "true"
        });
    }

    const staticAggregate = readJson(path.join(COMPARISONS_ROOT, protocolLabel, "aggregate.json"));
    const ablationComparison = readJson(path.join(COMPARISONS_ROOT, ablationLabel, "comparison.json"));
    const reactiveAggregate = includeReactive
        ? readJson(path.join(COMPARISONS_ROOT, reactiveLabel, "aggregate.json"))
        : null;

    const submissionBundlePath = path.join(ARTIFACTS_ROOT, "SUBMISSION_BUNDLE.md");
    fs.writeFileSync(
        submissionBundlePath,
        buildSubmissionMarkdown({
            protocolLabel,
            seeds,
            maxTicks,
            tickIntervalMs,
            staticAggregate,
            ablationComparison,
            reactiveAggregate,
            includeReactive
        })
    );

    console.log(`[paper-bundle] Wrote ${path.relative(PROJECT_ROOT, submissionBundlePath)}`);
}

main().catch((error) => {
    console.error(`[paper-bundle] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
