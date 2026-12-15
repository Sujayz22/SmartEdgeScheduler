const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { summarizeMetrics } = require("./metrics-summary");

const ROOT = path.resolve(__dirname, "..");
const RUNS_DIR = path.join(ROOT, "artifacts", "runs");
const COMPARISONS_DIR = path.join(ROOT, "artifacts", "comparisons");
const SENSITIVITY_DIR = path.join(ROOT, "artifacts", "sensitivity");

const REPLICATION_SEEDS = [
    "50001", "50003", "50007", "50011", "50013",
    "50017", "50021", "50023", "50027", "50031",
    "50033", "50037", "50041", "50047", "50051",
    "50053", "50057", "50059", "50063", "50069"
];
const STRESS_SEEDS = REPLICATION_SEEDS.slice(0, 10);
const CODEF_WINDOWS = Array.from({ length: 25 }, (_, i) => `w${String(i + 1).padStart(2, "0")}`);
const CONCURRENCY = Math.max(1, Number(process.env.CONCURRENCY || 4));

const VARIANT_ENV = {
    main: {
        runVariant: "main",
        env: {
            FORCE_FALLBACK_POLICY: "false",
            DISABLE_DQN_TRAINING: "false",
            FORCE_MOVING_AVERAGE_PREDICTOR: "false",
            DISABLE_LSTM_TRAINING: "false"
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
    baseline: {
        runVariant: "baseline",
        env: {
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
    no_action: {
        runVariant: "no-action",
        env: {
            POLICY_PROFILE: "no_action",
            FORCE_FALLBACK_POLICY: "true",
            DISABLE_DQN_TRAINING: "true",
            FORCE_MOVING_AVERAGE_PREDICTOR: "true",
            DISABLE_LSTM_TRAINING: "true"
        }
    }
};

const T_CRITICAL_975 = {
    1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571,
    6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
    11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131,
    16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086,
    24: 2.064
};

function choose(n, k) {
    let v = 1;
    for (let i = 1; i <= k; i += 1) v = v * (n - i + 1) / i;
    return v;
}

function mean(values) {
    const valid = values.filter(Number.isFinite);
    return valid.length ? Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(4)) : null;
}

function sd(values) {
    const valid = values.filter(Number.isFinite);
    if (valid.length < 2) return 0;
    const m = valid.reduce((a, b) => a + b, 0) / valid.length;
    return Number(Math.sqrt(valid.reduce((a, b) => a + (b - m) ** 2, 0) / (valid.length - 1)).toFixed(4));
}

function pairedStats(leftValues, rightValues) {
    // Positive improvement = right - left (lower is better for error/cost)
    const diffs = leftValues.map((l, i) => Number((rightValues[i] - l).toFixed(8)));
    const n = diffs.length;
    const m = diffs.reduce((a, b) => a + b, 0) / n;
    const s = n > 1 ? Math.sqrt(diffs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)) : 0;
    const crit = T_CRITICAL_975[n - 1] || 1.96;
    const hw = n > 1 ? crit * s / Math.sqrt(n) : 0;
    const wins = diffs.filter((d) => d > 0).length;
    const losses = diffs.filter((d) => d < 0).length;
    const ties = n - wins - losses;
    const nonTies = wins + losses;
    let tail = 0;
    for (let k = 0; k <= Math.min(wins, losses); k += 1) tail += choose(nonTies, k);
    const signP = nonTies === 0 ? 1 : Math.min(1, 2 * tail / (2 ** nonTies));
    return {
        n,
        meanImprovement: Number(m.toFixed(4)),
        sdImprovement: Number(s.toFixed(4)),
        ci95T: [Number((m - hw).toFixed(4)), Number((m + hw).toFixed(4))],
        wins,
        losses,
        ties,
        exactTwoSidedSignP: Number(signP.toFixed(6))
    };
}

function runSingleArtifact({ runLabel, variant, seed, profile, tracePath, extraEnv = {} }) {
    const manifestPath = path.join(RUNS_DIR, runLabel, "manifest.json");
    const metricsPath = path.join(RUNS_DIR, runLabel, "metrics.csv");
    if (fs.existsSync(manifestPath) && fs.existsSync(metricsPath)) {
        return Promise.resolve({ runLabel, cached: true });
    }
    const spec = VARIANT_ENV[variant];
    if (!spec) throw new Error(`Unknown variant: ${variant}`);
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [path.join("scripts", "run-artifact.js")], {
            cwd: ROOT,
            env: {
                ...process.env,
                RANDOM_SEED: String(seed),
                MAX_TICKS: "200",
                TICK_INTERVAL_MS: "0",
                RUN_LABEL: runLabel,
                RUN_VARIANT: spec.runVariant,
                REACTIVE_SIMULATOR: "true",
                USE_PROMETHEUS: "false",
                SIMULATOR_WORKLOAD_PROFILE: profile,
                SIMULATOR_TRACE_PATH: tracePath,
                QUIET_ARTIFACT: "true",
                SKIP_PLOTS: "true",
                ...spec.env,
                ...extraEnv
            },
            stdio: "ignore"
        });
        child.on("error", reject);
        child.on("exit", (code) => {
            if (code === 0) resolve({ runLabel, cached: false });
            else reject(new Error(`${runLabel} exited with ${code}`));
        });
    });
}

async function runPool(tasks, concurrency) {
    let next = 0;
    let done = 0;
    const total = tasks.length;
    async function worker() {
        while (next < total) {
            const idx = next++;
            const task = tasks[idx];
            await runSingleArtifact(task);
            done += 1;
            if (done % 10 === 0 || done === total) {
                console.log(`[pub-exp] Progress: ${done}/${total}`);
            }
        }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, total) }, worker));
}

function readRunSummary(runLabel) {
    const metricsPath = path.join(RUNS_DIR, runLabel, "metrics.csv");
    return summarizeMetrics(metricsPath);
}

function summarizeVariantGroup(runsByKey) {
    const keys = Object.keys(runsByKey);
    const summaries = keys.map((k) => runsByKey[k]);
    const counts = { IGNORE: 0, RESIZE: 0, MIGRATE: 0 };
    for (const s of summaries) {
        counts.IGNORE += s.actionCounts.IGNORE || 0;
        counts.RESIZE += s.actionCounts.RESIZE || 0;
        counts.MIGRATE += s.actionCounts.MIGRATE || 0;
    }
    return {
        n: summaries.length,
        meanMae: mean(summaries.map((s) => s.predictionMae)),
        sdMae: sd(summaries.map((s) => s.predictionMae)),
        meanRmse: mean(summaries.map((s) => s.predictionRmse)),
        sdRmse: sd(summaries.map((s) => s.predictionRmse)),
        meanCausalMae: mean(summaries.map((s) => s.causalPredictionMae)),
        sdCausalMae: sd(summaries.map((s) => s.causalPredictionMae)),
        meanCausalRmse: mean(summaries.map((s) => s.causalPredictionRmse)),
        sdCausalRmse: sd(summaries.map((s) => s.causalPredictionRmse)),
        meanCausalNormalMae: mean(summaries.map((s) => s.causalNormalPeriodMae)),
        meanCausalPostActionMae: mean(summaries.map((s) => s.causalPostActionPeriodMae)),
        totalCausalPostActionCount: summaries.reduce((a, s) => a + (s.causalPostActionPeriodCount || 0), 0),
        meanNormalMae: mean(summaries.map((s) => s.normalPeriodMae)),
        meanPostActionMae: mean(summaries.map((s) => s.postActionPeriodMae)),
        totalPostActionCount: summaries.reduce((a, s) => a + (s.postActionPeriodCount || 0), 0),
        meanInterventionCost: mean(summaries.map((s) => s.interventionCost)),
        sdInterventionCost: sd(summaries.map((s) => s.interventionCost)),
        meanDisruptionCost: mean(summaries.map((s) => s.disruptionCost)),
        meanSafetyScore: mean(summaries.map((s) => s.safetyScore)),
        meanFalseInterventions: mean(summaries.map((s) => s.falseInterventionCount)),
        meanBatteryCriticalTicks: mean(summaries.map((s) => s.batteryCriticalTicks)),
        meanBatteryDepletionTicks: mean(summaries.map((s) => s.batteryDepletionTicks)),
        meanThermalViolationTicks: mean(summaries.map((s) => s.thermalViolationTicks)),
        minBatteryAcrossRuns: Number(Math.min(...summaries.map((s) => s.minBattery)).toFixed(4)),
        maxTempAcrossRuns: Number(Math.max(...summaries.map((s) => s.maxTemp)).toFixed(4)),
        actionTotals: counts
    };
}

function buildPairedRows(variants, summariesByVariant, keys, referenceVariant) {
    const refSummaries = keys.map((k) => summariesByVariant[referenceVariant][k]);
    return variants
        .filter((v) => v !== referenceVariant)
        .map((v) => {
            const curSummaries = keys.map((k) => summariesByVariant[v][k]);
            return {
                variant: v,
                reference: referenceVariant,
                legacyMaeVsRef: pairedStats(
                    curSummaries.map((s) => s.predictionMae),
                    refSummaries.map((s) => s.predictionMae)
                ),
                causalMaeVsRef: pairedStats(
                    curSummaries.map((s) => s.causalPredictionMae),
                    refSummaries.map((s) => s.causalPredictionMae)
                ),
                causalRmseVsRef: pairedStats(
                    curSummaries.map((s) => s.causalPredictionRmse),
                    refSummaries.map((s) => s.causalPredictionRmse)
                ),
                interventionCostVsRef: pairedStats(
                    curSummaries.map((s) => s.interventionCost),
                    refSummaries.map((s) => s.interventionCost)
                )
            };
        });
}

async function runFactorialStudy() {
    console.log("[pub-exp] 1/4 Running 20-seed factorial & control matrix...");
    const variants = [
        "action_conditioned",
        "main",
        "predictor_only",
        "ma_dqn",
        "baseline",
        "hpa_like",
        "conservative_heuristic",
        "no_action"
    ];
    const tasks = [];
    const runMap = {};
    for (const v of variants) runMap[v] = {};

    for (const seed of REPLICATION_SEEDS) {
        const tracePath = path.join(ROOT, "artifacts", "traces", `seed-${seed}-normal.csv`);
        for (const v of variants) {
            let runLabel;
            if (v === "main" || v === "baseline") {
                runLabel = `ieee-extension-reactive-20x200-seed-${seed}-${v}`;
            } else {
                runLabel = `pub-factorial-20x200-seed-${seed}-${v}`;
            }
            runMap[v][seed] = runLabel;
            tasks.push({ runLabel, variant: v, seed, profile: "normal", tracePath });
        }
    }
    await runPool(tasks, CONCURRENCY);

    const summariesByVariant = {};
    const aggregateByVariant = {};
    for (const v of variants) {
        summariesByVariant[v] = {};
        for (const seed of REPLICATION_SEEDS) {
            summariesByVariant[v][seed] = readRunSummary(runMap[v][seed]);
        }
        aggregateByVariant[v] = summarizeVariantGroup(summariesByVariant[v]);
    }

    const vsBaseline = buildPairedRows(variants, summariesByVariant, REPLICATION_SEEDS, "baseline");
    const vsMain = buildPairedRows(variants, summariesByVariant, REPLICATION_SEEDS, "main");
    const outDir = path.join(COMPARISONS_DIR, "publication-factorial-20x200");
    fs.mkdirSync(outDir, { recursive: true });
    const report = {
        study: "20-seed factorial ablation, action-conditioned LSTM, and policy control matrix",
        profile: "normal",
        seeds: REPLICATION_SEEDS,
        variants,
        aggregates: aggregateByVariant,
        pairedVsBaseline: vsBaseline,
        pairedVsMain: vsMain
    };
    fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2) + "\n");

    const lines = [
        "# 20-Seed Factorial, Action-Conditioned, and Control Matrix",
        "",
        `Seeds (${REPLICATION_SEEDS.length}): ${REPLICATION_SEEDS.join(", ")}. Identical exogenous normal-load traces.`,
        "",
        "| Variant | Causal MAE +/- SD | Causal RMSE +/- SD | Causal Normal MAE | Causal Post-Action MAE (n) | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
        ...variants.map((v) => {
            const a = aggregateByVariant[v];
            return `| ${v} | ${a.meanCausalMae} +/- ${a.sdCausalMae} | ${a.meanCausalRmse} +/- ${a.sdCausalRmse} | ${a.meanCausalNormalMae} | ${a.meanCausalPostActionMae ?? "n/a"} (${a.totalCausalPostActionCount}) | ${a.meanMae} +/- ${a.sdMae} | ${a.meanInterventionCost} | ${a.meanSafetyScore} | ${a.actionTotals.RESIZE}/${a.actionTotals.MIGRATE} |`;
        }),
        "",
        "## Paired Causal MAE Contrasts vs. Baseline (baseline - variant; positive favors variant)",
        "",
        "| Variant | Mean Causal MAE Gain [95% CI] | Wins/Losses/Ties | Exact sign p |",
        "|---|---:|---:|---:|",
        ...vsBaseline.map((r) => `| ${r.variant} | ${r.causalMaeVsRef.meanImprovement} [${r.causalMaeVsRef.ci95T[0]}, ${r.causalMaeVsRef.ci95T[1]}] | ${r.causalMaeVsRef.wins}/${r.causalMaeVsRef.losses}/${r.causalMaeVsRef.ties} | ${r.causalMaeVsRef.exactTwoSidedSignP} |`),
        "",
        "## Paired Causal MAE Contrasts vs. Main (main - variant; positive favors variant)",
        "",
        "| Variant | Mean Causal MAE Gain [95% CI] | Wins/Losses/Ties | Exact sign p |",
        "|---|---:|---:|---:|",
        ...vsMain.map((r) => `| ${r.variant} | ${r.causalMaeVsRef.meanImprovement} [${r.causalMaeVsRef.ci95T[0]}, ${r.causalMaeVsRef.ci95T[1]}] | ${r.causalMaeVsRef.wins}/${r.causalMaeVsRef.losses}/${r.causalMaeVsRef.ties} | ${r.causalMaeVsRef.exactTwoSidedSignP} |`)
    ];
    fs.writeFileSync(path.join(outDir, "report.md"), lines.join("\n") + "\n");
}

async function runStressActionConditionedStudy() {
    console.log("[pub-exp] 2/4 Running 10-seed migration-stress action-conditioned study...");
    const variants = ["action_conditioned", "main", "baseline"];
    const tasks = [];
    const runMap = { action_conditioned: {}, main: {}, baseline: {} };

    for (const seed of STRESS_SEEDS) {
        const tracePath = path.join(ROOT, "artifacts", "traces", `seed-${seed}-migration_stress.csv`);
        for (const v of variants) {
            const runLabel = (v === "main" || v === "baseline")
                ? `sensitivity-migration_stress-base-effects-seed-${seed}-${v}`
                : `pub-stress-10x200-seed-${seed}-${v}`;
            runMap[v][seed] = runLabel;
            tasks.push({ runLabel, variant: v, seed, profile: "migration_stress", tracePath });
        }
    }
    await runPool(tasks, CONCURRENCY);

    const summariesByVariant = {};
    const aggregateByVariant = {};
    for (const v of variants) {
        summariesByVariant[v] = {};
        for (const seed of STRESS_SEEDS) {
            summariesByVariant[v][seed] = readRunSummary(runMap[v][seed]);
        }
        aggregateByVariant[v] = summarizeVariantGroup(summariesByVariant[v]);
    }
    const vsMain = buildPairedRows(variants, summariesByVariant, STRESS_SEEDS, "main");
    const vsBaseline = buildPairedRows(variants, summariesByVariant, STRESS_SEEDS, "baseline");

    const outDir = path.join(COMPARISONS_DIR, "publication-action-conditioned-stress-10x200");
    fs.mkdirSync(outDir, { recursive: true });
    const report = {
        study: "10-seed migration-stress evaluation of action-conditioned LSTM vs unconditioned main and baseline",
        profile: "migration_stress",
        seeds: STRESS_SEEDS,
        variants,
        aggregates: aggregateByVariant,
        pairedVsMain: vsMain,
        pairedVsBaseline: vsBaseline
    };
    fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2) + "\n");
    const lines = [
        "# 10-Seed Migration-Stress Study (Action-Conditioned vs. Main vs. Baseline)",
        "",
        "| Variant | Causal MAE +/- SD | Causal Normal MAE | Causal Post-Action MAE (n) | Legacy MAE +/- SD | Cost/run | Disruption/run | Crit ticks/run | R/M totals |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
        ...variants.map((v) => {
            const a = aggregateByVariant[v];
            return `| ${v} | ${a.meanCausalMae} +/- ${a.sdCausalMae} | ${a.meanCausalNormalMae} | ${a.meanCausalPostActionMae} (${a.totalCausalPostActionCount}) | ${a.meanMae} +/- ${a.sdMae} | ${a.meanInterventionCost} | ${a.meanDisruptionCost} | ${a.meanBatteryCriticalTicks} | ${a.actionTotals.RESIZE}/${a.actionTotals.MIGRATE} |`;
        })
    ];
    fs.writeFileSync(path.join(outDir, "report.md"), lines.join("\n") + "\n");
}

async function runTemperatureSensitivity() {
    console.log("[pub-exp] 3/4 Running temperature-gain sensitivity (2.5x)...");
    const profiles = ["normal", "migration_stress"];
    const tasks = [];
    const results = [];

    for (const profile of profiles) {
        for (const seed of STRESS_SEEDS) {
            const tracePath = path.join(ROOT, "artifacts", "traces", `seed-${seed}-${profile}.csv`);
            for (const v of ["main", "baseline"]) {
                tasks.push({
                    runLabel: `pub-temp25-${profile}-seed-${seed}-${v}`,
                    variant: v,
                    seed,
                    profile,
                    tracePath,
                    extraEnv: { SIM_TEMPERATURE_GAIN_SCALE: "2.5" }
                });
            }
        }
    }
    await runPool(tasks, CONCURRENCY);

    for (const profile of profiles) {
        const leftMap = {};
        const rightMap = {};
        for (const seed of STRESS_SEEDS) {
            leftMap[seed] = readRunSummary(`pub-temp25-${profile}-seed-${seed}-main`);
            rightMap[seed] = readRunSummary(`pub-temp25-${profile}-seed-${seed}-baseline`);
        }
        const leftAgg = summarizeVariantGroup(leftMap);
        const rightAgg = summarizeVariantGroup(rightMap);
        const legacyPaired = pairedStats(
            STRESS_SEEDS.map((s) => leftMap[s].predictionMae),
            STRESS_SEEDS.map((s) => rightMap[s].predictionMae)
        );
        const causalPaired = pairedStats(
            STRESS_SEEDS.map((s) => leftMap[s].causalPredictionMae),
            STRESS_SEEDS.map((s) => rightMap[s].causalPredictionMae)
        );
        results.push({
            profile,
            temperatureGainScale: 2.5,
            legacyMaeGain: legacyPaired,
            causalMaeGain: causalPaired,
            left: leftAgg,
            right: rightAgg
        });
    }

    fs.mkdirSync(SENSITIVITY_DIR, { recursive: true });
    fs.writeFileSync(path.join(SENSITIVITY_DIR, "temperature-sensitivity.json"), JSON.stringify({
        protocol: "Paired main-vs-baseline replay on saved exogenous traces with SIM_TEMPERATURE_GAIN_SCALE=2.5 (10 seeds per profile).",
        seeds: STRESS_SEEDS,
        results
    }, null, 2) + "\n");
    const lines = [
        "# Temperature-Gain Sensitivity (2.5x Heat Gain)",
        "",
        "| Profile | Legacy MAE gain [95% CI] | Causal MAE gain [95% CI] | Cost F/B | Crit ticks F/B | Thermal violation ticks F/B | Max temp F/B | Safety F/B |",
        "|---|---:|---:|---:|---:|---:|---:|---:|",
        ...results.map((r) => `| ${r.profile} | ${r.legacyMaeGain.meanImprovement} [${r.legacyMaeGain.ci95T[0]}, ${r.legacyMaeGain.ci95T[1]}] | ${r.causalMaeGain.meanImprovement} [${r.causalMaeGain.ci95T[0]}, ${r.causalMaeGain.ci95T[1]}] | ${r.left.meanInterventionCost}/${r.right.meanInterventionCost} | ${r.left.meanBatteryCriticalTicks}/${r.right.meanBatteryCriticalTicks} | ${r.left.meanThermalViolationTicks}/${r.right.meanThermalViolationTicks} | ${r.left.maxTempAcrossRuns}/${r.right.maxTempAcrossRuns} | ${r.left.meanSafetyScore}/${r.right.meanSafetyScore} |`)
    ];
    fs.writeFileSync(path.join(SENSITIVITY_DIR, "temperature-sensitivity.md"), lines.join("\n") + "\n");
}

async function runCodefReplayStudy() {
    console.log("[pub-exp] 4/4 Running 25-window CODEF Experiment 3 trace replay...");
    const codefManifest = JSON.parse(
        fs.readFileSync(path.join(ROOT, "artifacts", "traces", "codef", "manifest.json"), "utf8")
    );
    const variants = ["action_conditioned", "main", "baseline", "hpa_like", "no_action"];
    const tasks = [];
    const runMap = {};
    for (const v of variants) runMap[v] = {};

    for (let i = 0; i < CODEF_WINDOWS.length; i += 1) {
        const w = CODEF_WINDOWS[i];
        const seed = String(60001 + i);
        const tracePath = path.join(ROOT, "artifacts", "traces", "codef", `seed-${w}-codef.csv`);
        for (const v of variants) {
            const runLabel = `pub-codef-25x200-${w}-${v}`;
            runMap[v][w] = runLabel;
            tasks.push({ runLabel, variant: v, seed, profile: "codef", tracePath });
        }
    }
    await runPool(tasks, CONCURRENCY);

    const summariesByVariant = {};
    for (const v of variants) {
        summariesByVariant[v] = {};
        for (const w of CODEF_WINDOWS) {
            summariesByVariant[v][w] = readRunSummary(runMap[v][w]);
        }
    }

    const activeWindows = codefManifest.windows.filter((w) => w.regime === "active").map((w) => w.windowId);
    const lowWindows = codefManifest.windows.filter((w) => w.regime === "low_load").map((w) => w.windowId);

    function sliceRegime(keys) {
        const agg = {};
        const sliceMap = {};
        for (const v of variants) {
            sliceMap[v] = {};
            for (const k of keys) sliceMap[v][k] = summariesByVariant[v][k];
            agg[v] = summarizeVariantGroup(sliceMap[v]);
        }
        return {
            windowIds: keys,
            aggregates: agg,
            pairedVsBaseline: buildPairedRows(variants, sliceMap, keys, "baseline"),
            pairedVsMain: buildPairedRows(variants, sliceMap, keys, "main")
        };
    }

    const outDir = path.join(COMPARISONS_DIR, "publication-codef-25x200");
    fs.mkdirSync(outDir, { recursive: true });
    const report = {
        study: "CODEF Experiment 3 25-window exogenous worker trace replay (semi-synthetic: real CPU trace + modeled action/battery/thermal dynamics)",
        all25: sliceRegime(CODEF_WINDOWS),
        active11: sliceRegime(activeWindows),
        lowLoad14: sliceRegime(lowWindows)
    };
    fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2) + "\n");

    const lines = [
        "# CODEF Experiment 3 Trace Replay (25 Non-Overlapping 200-Tick Windows)",
        "",
        "Semi-synthetic replay: exogenous CPU trace from CODEF Experiment 3 (`data/normalized/codef-experiment3-worker.csv`); action effects, battery, and thermal transitions remain simulator-modeled.",
        "",
        "## All 25 Windows (5,000 ticks)",
        "",
        "| Variant | Causal MAE +/- SD | Causal Post-Action MAE (n) | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |",
        "|---|---:|---:|---:|---:|---:|---:|",
        ...variants.map((v) => {
            const a = report.all25.aggregates[v];
            return `| ${v} | ${a.meanCausalMae} +/- ${a.sdCausalMae} | ${a.meanCausalPostActionMae ?? "n/a"} (${a.totalCausalPostActionCount}) | ${a.meanMae} +/- ${a.sdMae} | ${a.meanInterventionCost} | ${a.meanSafetyScore} | ${a.actionTotals.RESIZE}/${a.actionTotals.MIGRATE} |`;
        }),
        "",
        `## Active Bursty Windows (${activeWindows.length} windows: ${activeWindows.join(", ")})`,
        "",
        "| Variant | Causal MAE +/- SD | Causal Post-Action MAE (n) | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |",
        "|---|---:|---:|---:|---:|---:|---:|",
        ...variants.map((v) => {
            const a = report.active11.aggregates[v];
            return `| ${v} | ${a.meanCausalMae} +/- ${a.sdCausalMae} | ${a.meanCausalPostActionMae ?? "n/a"} (${a.totalCausalPostActionCount}) | ${a.meanMae} +/- ${a.sdMae} | ${a.meanInterventionCost} | ${a.meanSafetyScore} | ${a.actionTotals.RESIZE}/${a.actionTotals.MIGRATE} |`;
        }),
        "",
        `## Low-Load Windows (${lowWindows.length} windows)`,
        "",
        "| Variant | Causal MAE +/- SD | Legacy MAE +/- SD | Cost/run | Safety | R/M totals |",
        "|---|---:|---:|---:|---:|---:|",
        ...variants.map((v) => {
            const a = report.lowLoad14.aggregates[v];
            return `| ${v} | ${a.meanCausalMae} +/- ${a.sdCausalMae} | ${a.meanMae} +/- ${a.sdMae} | ${a.meanInterventionCost} | ${a.meanSafetyScore} | ${a.actionTotals.RESIZE}/${a.actionTotals.MIGRATE} |`;
        })
    ];
    fs.writeFileSync(path.join(outDir, "report.md"), lines.join("\n") + "\n");
}

async function main() {
    const start = Date.now();
    await runFactorialStudy();
    await runStressActionConditionedStudy();
    await runTemperatureSensitivity();
    await runCodefReplayStudy();
    console.log(`[pub-exp] All studies complete in ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
    console.error(`[pub-exp] Failed: ${err.stack || err.message}`);
    process.exitCode = 1;
});
