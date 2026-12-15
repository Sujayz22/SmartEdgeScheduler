const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const COMPARISONS = path.join(ROOT, "artifacts", "comparisons");
const OUTPUT_DIR = path.join(ROOT, "artifacts", "sensitivity");
const DEFAULT_SEEDS = "50001,50003,50007,50011,50013,50017,50021,50023,50027,50031";
const T_CRITICAL_975 = { 1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228, 11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131, 16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086, 21: 2.080, 22: 2.074, 23: 2.069, 24: 2.064, 25: 2.060, 26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042 };
const SCENARIOS = [
    { id: "weak-actions", effect: 0.5, duration: 0.5, cost: 1, batteryDrain: 1, temperatureGain: 1 },
    { id: "base-effects", effect: 1, duration: 1, cost: 1, batteryDrain: 1, temperatureGain: 1 },
    { id: "costly-actions", effect: 1, duration: 1, cost: 1.5, batteryDrain: 1, temperatureGain: 1 },
    { id: "high-battery-drain", effect: 1, duration: 1, cost: 1, batteryDrain: 2, temperatureGain: 1 }
];

function runReport(label, seeds, profile, scenario, traceDirectory) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [path.join("scripts", "run-multi-seed-report.js")], {
            cwd: ROOT,
            env: {
                ...process.env,
                SEEDS: seeds.join(","),
                MAX_TICKS: "200",
                TICK_INTERVAL_MS: "0",
                COMPARISON_LABEL: label,
                LEFT_VARIANT: "main",
                RIGHT_VARIANT: "baseline",
                REACTIVE_SIMULATOR: "true",
                QUIET_ARTIFACT: "true",
                SIMULATOR_WORKLOAD_PROFILE: profile,
                EXOGENOUS_TRACE_DIR: traceDirectory,
                SIM_ACTION_EFFECT_SCALE: String(scenario.effect),
                SIM_ACTION_DURATION_SCALE: String(scenario.duration),
                SIM_ACTION_COST_SCALE: String(scenario.cost),
                SIM_BATTERY_DRAIN_SCALE: String(scenario.batteryDrain),
                SIM_TEMPERATURE_GAIN_SCALE: String(scenario.temperatureGain)
            },
            stdio: "inherit"
        });
        child.on("error", reject);
        child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(`${label} exited with ${code}`)));
    });
}

function summarize(aggregate) {
    const improvements = aggregate.perSeed.map((row) => Number((row.rightMae - row.leftMae).toFixed(8)));
    const n = improvements.length;
    const mean = improvements.reduce((sum, value) => sum + value, 0) / n;
    const sd = n > 1 ? Math.sqrt(improvements.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1)) : 0;
    const critical = T_CRITICAL_975[n - 1] || 1.96;
    const halfWidth = n > 1 ? critical * sd / Math.sqrt(n) : 0;
    const wins = improvements.filter((value) => value > 0).length;
    const losses = improvements.filter((value) => value < 0).length;
    const ties = n - wins - losses;
    const nonTies = wins + losses;
    let tail = 0;
    for (let k = 0; k <= Math.min(wins, losses); k += 1) {
        tail += choose(nonTies, k);
    }
    const signP = nonTies === 0 ? 1 : Math.min(1, 2 * tail / (2 ** nonTies));
    return {
        n, meanPairedMaeImprovement: Number(mean.toFixed(4)),
        ci95T: [Number((mean - halfWidth).toFixed(4)), Number((mean + halfWidth).toFixed(4))],
        wins, losses, ties, exactTwoSidedSignP: Number(signP.toFixed(6)),
        meanLeftMae: aggregate.meanLeftMae, meanRightMae: aggregate.meanRightMae,
        meanLeftCost: aggregate.meanLeftInterventionCost, meanRightCost: aggregate.meanRightInterventionCost,
        meanLeftSafety: aggregate.meanLeftSafetyScore, meanRightSafety: aggregate.meanRightSafetyScore,
        comparisonLabel: aggregate.comparisonLabel
    };
}

function choose(n, k) {
    let value = 1;
    for (let i = 1; i <= k; i += 1) value = value * (n - i + 1) / i;
    return value;
}

async function main() {
    const seeds = (process.env.SEEDS || DEFAULT_SEEDS).split(",").map((value) => value.trim()).filter(Boolean);
    const profiles = (process.env.SENSITIVITY_PROFILES || "normal,migration_stress").split(",").map((value) => value.trim()).filter(Boolean);
    const traceDirectory = path.resolve(process.env.EXOGENOUS_TRACE_DIR || path.join(ROOT, "artifacts", "traces"));
    const results = [];
    for (const profile of profiles) {
        for (const scenario of SCENARIOS) {
            const label = `sensitivity-${profile}-${scenario.id}`;
            await runReport(label, seeds, profile, scenario, traceDirectory);
            const aggregatePath = path.join(COMPARISONS, label, "aggregate.json");
            const aggregate = JSON.parse(fs.readFileSync(aggregatePath, "utf8"));
            results.push({ profile, ...scenario, ...summarize(aggregate) });
        }
    }
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    const report = {
        protocol: "Paired main-vs-baseline replay on identical saved exogenous traces; 200 ticks; sensitivity to hand-specified action and battery assumptions.",
        seeds, profiles, traceDirectory: path.relative(ROOT, traceDirectory),
        scenarios: SCENARIOS, results
    };
    fs.writeFileSync(path.join(OUTPUT_DIR, "assumption-sensitivity.json"), JSON.stringify(report, null, 2));
    const lines = [
        "# Simulator Assumption Sensitivity",
        "",
        report.protocol,
        "",
        `Seeds: ${seeds.join(", ")}. Identical exogenous traces are replayed for both policies and all assumption settings. Ties are excluded from the exact sign test. Positive paired MAE improvement favors the learned configuration.`,
        "",
        "| Workload | Assumption | MAE improvement (95% paired-t CI) | Wins/Losses/Ties | Exact sign p | Mean cost (learned / baseline) | Mean safety (learned / baseline) |",
        "|---|---|---:|---:|---:|---:|---:|",
        ...results.map((r) => `| ${r.profile} | ${r.id} | ${r.meanPairedMaeImprovement} [${r.ci95T[0]}, ${r.ci95T[1]}] | ${r.wins}/${r.losses}/${r.ties} | ${r.exactTwoSidedSignP} | ${r.meanLeftCost} / ${r.meanRightCost} | ${r.meanLeftSafety} / ${r.meanRightSafety} |`),
        "",
        "These are sensitivity checks of a hand-specified simulator, not parameter calibration or real-cluster validation. Interpret effects relative to the selected model variants; do not report one sensitivity row as a confirmatory primary result."
    ];
    fs.writeFileSync(path.join(OUTPUT_DIR, "assumption-sensitivity.md"), lines.join("\n") + "\n");
    console.log(`[sensitivity] Wrote ${results.length} conditions to artifacts/sensitivity`);
}

main().catch((error) => {
    console.error(`[sensitivity] Failed: ${error.stack || error.message}`);
    process.exitCode = 1;
});
