const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { summarizeMetrics } = require("../scripts/metrics-summary");

test("summarizeMetrics reports survival and intervention-quality metrics", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "smart-edge-metrics-"));
    const metricsPath = path.join(directory, "metrics.csv");
    fs.writeFileSync(
        metricsPath,
        [
            "timestamp,cpu,predicted,battery,temp,action,actionLabel",
            "1,50,55,100,30,0,IGNORE",
            "2,60,65,19,76,1,RESIZE",
            "3,70,70,0,80,2,MIGRATE",
            "4,50,50,30,30,2,MIGRATE",
            "5,50,50,30,30,1,RESIZE"
        ].join("\n")
    );

    const summary = summarizeMetrics(metricsPath);

    assert.equal(summary.tickCount, 5);
    assert.equal(summary.batteryCriticalTicks, 2);
    assert.equal(summary.batteryDepletionTicks, 1);
    assert.equal(summary.firstLowBatteryTick, 2);
    assert.equal(summary.firstBatteryDepletionTick, 3);
    assert.equal(summary.thermalViolationTicks, 2);
    assert.equal(summary.falseMigrationCount, 1);
    assert.equal(summary.falseResizeCount, 1);
    assert.equal(summary.falseInterventionCount, 2);
    assert.equal(summary.interventionCost, 8);
    assert.equal(summary.disruptionCost, 12);
    assert.equal(summary.safetyScore, -340);
});

test("summarizeMetrics separates normal and post-intervention prediction error", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "smart-edge-action-aware-"));
    const metricsPath = path.join(directory, "metrics.csv");
    fs.writeFileSync(
        metricsPath,
        [
            "timestamp,cpu,predicted,battery,temp,action,actionLabel,previousActionLabel,recentInterventionLabel,ticksSinceIntervention",
            "1,50,50,100,30,0,IGNORE,NONE,NONE,",
            "2,70,60,100,30,1,RESIZE,IGNORE,NONE,",
            "3,40,60,98,30,0,IGNORE,RESIZE,RESIZE,1",
            "4,42,50,98,30,0,IGNORE,IGNORE,RESIZE,2",
            "5,50,50,98,30,0,IGNORE,IGNORE,RESIZE,4"
        ].join("\n")
    );

    const summary = summarizeMetrics(metricsPath);

    assert.equal(summary.normalPeriodCount, 3);
    assert.equal(summary.normalPeriodMae, 3.3333);
    assert.equal(summary.postActionPeriodCount, 2);
    assert.equal(summary.postActionPeriodMae, 14);
    assert.equal(summary.postResizePeriodCount, 2);
    assert.equal(summary.postResizePeriodMae, 14);
    assert.equal(summary.postMigratePeriodCount, 0);
    assert.equal(summary.postMigratePeriodMae, null);
    assert.equal(summary.causalTickCount, 4);
    assert.equal(summary.causalPredictionMae, 14.5);
    assert.equal(summary.causalNormalPeriodCount, 2);
    assert.equal(summary.causalNormalPeriodMae, 10);
    assert.equal(summary.causalPostActionPeriodCount, 2);
    assert.equal(summary.causalPostActionPeriodMae, 19);
});

test("summarizeMetrics prefers postDecisionPredicted for causal evaluation when present", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "smart-edge-post-decision-"));
    const metricsPath = path.join(directory, "metrics.csv");
    fs.writeFileSync(
        metricsPath,
        [
            "timestamp,cpu,predicted,battery,temp,action,actionLabel,previousActionLabel,recentInterventionLabel,ticksSinceIntervention,postDecisionPredicted",
            "1,75,75,100,30,1,RESIZE,NONE,NONE,,60",
            "2,58,65,98,30,0,IGNORE,RESIZE,RESIZE,1,65",
            "3,66,66,98,30,0,IGNORE,IGNORE,RESIZE,2,66"
        ].join("\n")
    );

    const summary = summarizeMetrics(metricsPath);

    assert.equal(summary.causalTickCount, 2);
    assert.equal(summary.causalPredictionMae, 1.5);
    assert.equal(summary.causalPostActionPeriodCount, 2);
    assert.equal(summary.causalPostActionPeriodMae, 1.5);
});
