const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const COMPARISONS = path.join(ROOT, "artifacts", "comparisons");
const OUTPUT_DIR = path.join(ROOT, "artifacts", "sensitivity");
const SCENARIOS = ["weak-actions", "base-effects", "costly-actions", "high-battery-drain"];
const PROFILES = ["normal", "migration_stress"];
const T_CRITICAL_975 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228, 11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131, 16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086 };

function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function choose(n, k) {
    let value = 1;
    for (let i = 1; i <= k; i += 1) value = value * (n - i + 1) / i;
    return value;
}

function summarize(label) {
    const aggregate = JSON.parse(fs.readFileSync(path.join(COMPARISONS, label, "aggregate.json"), "utf8"));
    const differences = aggregate.perSeed.map((row) => Number((row.rightMae - row.leftMae).toFixed(8)));
    const n = differences.length;
    const average = mean(differences);
    const sd = n > 1 ? Math.sqrt(differences.reduce((sum, x) => sum + (x - average) ** 2, 0) / (n - 1)) : 0;
    const wins = differences.filter((x) => x > 0).length;
    const losses = differences.filter((x) => x < 0).length;
    const ties = n - wins - losses;
    const nonTies = wins + losses;
    let tail = 0;
    for (let k = 0; k <= Math.min(wins, losses); k += 1) tail += choose(nonTies, k);
    const halfWidth = n > 1 ? (T_CRITICAL_975[n - 1] || 1.96) * sd / Math.sqrt(n) : 0;
    return {
        label,
        seeds: aggregate.seeds,
        n,
        meanPairedMaeImprovement: Number(average.toFixed(4)),
        ci95T: [Number((average - halfWidth).toFixed(4)), Number((average + halfWidth).toFixed(4))],
        wins,
        losses,
        ties,
        exactTwoSidedSignP: Number((nonTies === 0 ? 1 : Math.min(1, 2 * tail / (2 ** nonTies))).toFixed(6)),
        meanLearnedMae: aggregate.meanLeftMae,
        meanBaselineMae: aggregate.meanRightMae,
        meanLearnedInterventionCost: aggregate.meanLeftInterventionCost,
        meanBaselineInterventionCost: aggregate.meanRightInterventionCost,
        meanLearnedDisruptionCost: aggregate.meanLeftDisruptionCost,
        meanBaselineDisruptionCost: aggregate.meanRightDisruptionCost,
        meanLearnedBatteryCriticalTicks: aggregate.meanLeftBatteryCriticalTicks,
        meanBaselineBatteryCriticalTicks: aggregate.meanRightBatteryCriticalTicks,
        meanLearnedBatteryDepletionTicks: aggregate.meanLeftBatteryDepletionTicks,
        meanBaselineBatteryDepletionTicks: aggregate.meanRightBatteryDepletionTicks,
        meanLearnedThermalViolationTicks: aggregate.meanLeftThermalViolationTicks,
        meanBaselineThermalViolationTicks: aggregate.meanRightThermalViolationTicks,
        meanLearnedSafetyScore: aggregate.meanLeftSafetyScore,
        meanBaselineSafetyScore: aggregate.meanRightSafetyScore
    };
}

function main() {
    const results = [];
    for (const profile of PROFILES) {
        for (const scenario of SCENARIOS) results.push({ profile, scenario, ...summarize(`sensitivity-${profile}-${scenario}`) });
    }
    const report = {
        protocol: "Paired main-vs-baseline replay on identical saved exogenous traces; 200 ticks; selected hand-specified action and battery assumptions.",
        seeds: results[0].seeds,
        profiles: PROFILES,
        results
    };
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUTPUT_DIR, "assumption-sensitivity.json"), JSON.stringify(report, null, 2));
    const lines = [
        "# Simulator Assumption Sensitivity", "", report.protocol, "",
        `Seeds: ${report.seeds.join(", ")}. Positive paired MAE improvement favors the learned configuration. Ties are excluded from the exact sign test.`, "",
        "| Profile | Assumption | MAE improvement (95% paired-t CI) | Wins/Losses/Ties | Exact sign p | Intervention cost (learned/baseline) | Disruption cost (learned/baseline) | Battery-critical ticks (learned/baseline) | Depletion ticks (learned/baseline) | Thermal-violation ticks (learned/baseline) | Safety score (learned/baseline) |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
        ...results.map((r) => `| ${r.profile} | ${r.scenario} | ${r.meanPairedMaeImprovement} [${r.ci95T[0]}, ${r.ci95T[1]}] | ${r.wins}/${r.losses}/${r.ties} | ${r.exactTwoSidedSignP} | ${r.meanLearnedInterventionCost} / ${r.meanBaselineInterventionCost} | ${r.meanLearnedDisruptionCost} / ${r.meanBaselineDisruptionCost} | ${r.meanLearnedBatteryCriticalTicks} / ${r.meanBaselineBatteryCriticalTicks} | ${r.meanLearnedBatteryDepletionTicks} / ${r.meanBaselineBatteryDepletionTicks} | ${r.meanLearnedThermalViolationTicks} / ${r.meanBaselineThermalViolationTicks} | ${r.meanLearnedSafetyScore} / ${r.meanBaselineSafetyScore} |`),
        "",
        "These checks perturb a hand-specified simulator; they are not parameter calibration or real-cluster validation. They are exploratory sensitivity rows, not independent confirmatory tests. Temperature dynamics remain at the base setting."
    ];
    fs.writeFileSync(path.join(OUTPUT_DIR, "assumption-sensitivity.md"), lines.join("\n") + "\n");
    console.log(`[sensitivity-report] Summarized ${results.length} saved conditions.`);
}

main();
