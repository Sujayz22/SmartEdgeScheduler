const fs = require("fs");

function parseNumber(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
}

function round(value) {
    return Number(value.toFixed(4));
}

const LOW_BATTERY_THRESHOLD = Number(process.env.LOW_BATTERY_THRESHOLD || 20);
const HIGH_TEMP_THRESHOLD = Number(process.env.HIGH_TEMP_THRESHOLD || 75);
const HIGH_LOAD_THRESHOLD = Number(process.env.HIGH_LOAD_THRESHOLD || 75);
const MIGRATE_PREDICTED_THRESHOLD = Number(process.env.MIGRATE_PREDICTED_THRESHOLD || 88);
const POST_ACTION_WINDOW = Number(process.env.POST_ACTION_WINDOW || 3);

function createErrorBucket() {
    return {
        count: 0,
        absErrorTotal: 0,
        squaredErrorTotal: 0
    };
}

function addError(bucket, error) {
    bucket.count += 1;
    bucket.absErrorTotal += Math.abs(error);
    bucket.squaredErrorTotal += error * error;
}

function summarizeErrorBucket(bucket) {
    if (bucket.count === 0) {
        return {
            count: 0,
            mae: null,
            rmse: null
        };
    }

    return {
        count: bucket.count,
        mae: round(bucket.absErrorTotal / bucket.count),
        rmse: round(Math.sqrt(bucket.squaredErrorTotal / bucket.count))
    };
}

function readMetrics(metricsPath) {
    const content = fs.readFileSync(metricsPath, "utf8").trim();
    if (!content) {
        return [];
    }

    const [headerLine, ...rows] = content.split(/\r?\n/);
    const headers = headerLine.split(",");

    return rows
        .filter(Boolean)
        .map((row) => {
            const values = row.split(",");
            return headers.reduce((entry, header, index) => {
                entry[header] = values[index];
                return entry;
            }, {});
        });
}

function summarizeMetrics(metricsPath) {
    const rows = readMetrics(metricsPath);
    if (rows.length === 0) {
        return {
            tickCount: 0,
            avgCpu: 0,
            avgPredicted: 0,
            predictionMae: 0,
            predictionRmse: 0,
            avgBattery: 0,
            minBattery: 0,
            batteryCriticalTicks: 0,
            batteryDepletionTicks: 0,
            firstLowBatteryTick: null,
            firstBatteryDepletionTick: null,
            batteryDeficitArea: 0,
            avgTemp: 0,
            maxTemp: 0,
            thermalViolationTicks: 0,
            loadViolationTicks: 0,
            falseMigrationCount: 0,
            falseResizeCount: 0,
            falseInterventionCount: 0,
            actionCounts: {
                IGNORE: 0,
                RESIZE: 0,
                MIGRATE: 0
            },
            interventionCost: 0,
            disruptionCost: 0,
            safetyScore: 0,
            normalPeriodCount: 0,
            normalPeriodMae: null,
            normalPeriodRmse: null,
            postActionPeriodCount: 0,
            postActionPeriodMae: null,
            postActionPeriodRmse: null,
            postResizePeriodCount: 0,
            postResizePeriodMae: null,
            postResizePeriodRmse: null,
            postMigratePeriodCount: 0,
            postMigratePeriodMae: null,
            postMigratePeriodRmse: null,
            causalTickCount: 0,
            causalPredictionMae: null,
            causalPredictionRmse: null,
            causalNormalPeriodCount: 0,
            causalNormalPeriodMae: null,
            causalNormalPeriodRmse: null,
            causalPostActionPeriodCount: 0,
            causalPostActionPeriodMae: null,
            causalPostActionPeriodRmse: null,
            causalPostResizePeriodCount: 0,
            causalPostResizePeriodMae: null,
            causalPostMigratePeriodCount: 0,
            causalPostMigratePeriodMae: null
        };
    }

    let cpuTotal = 0;
    let predictedTotal = 0;
    let batteryTotal = 0;
    let tempTotal = 0;
    let absErrorTotal = 0;
    let squaredErrorTotal = 0;
    let minBattery = Number.POSITIVE_INFINITY;
    let maxTemp = Number.NEGATIVE_INFINITY;
    let batteryCriticalTicks = 0;
    let batteryDepletionTicks = 0;
    let firstLowBatteryTick = null;
    let firstBatteryDepletionTick = null;
    let batteryDeficitArea = 0;
    let thermalViolationTicks = 0;
    let loadViolationTicks = 0;
    let falseMigrationCount = 0;
    let falseResizeCount = 0;
    const normalPeriodErrors = createErrorBucket();
    const postActionErrors = createErrorBucket();
    const postResizeErrors = createErrorBucket();
    const postMigrateErrors = createErrorBucket();
    const causalErrors = createErrorBucket();
    const causalNormalErrors = createErrorBucket();
    const causalPostActionErrors = createErrorBucket();
    const causalPostResizeErrors = createErrorBucket();
    const causalPostMigrateErrors = createErrorBucket();

    const actionCounts = {
        IGNORE: 0,
        RESIZE: 0,
        MIGRATE: 0
    };

    for (const [index, row] of rows.entries()) {
        const cpu = parseNumber(row.cpu);
        const predicted = parseNumber(row.predicted);
        const battery = parseNumber(row.battery);
        const temp = parseNumber(row.temp);
        const actionLabel = row.actionLabel || "UNKNOWN";
        const previousActionLabel = row.previousActionLabel || "NONE";
        const recentInterventionLabel = row.recentInterventionLabel || previousActionLabel;
        const ticksSinceIntervention = row.ticksSinceIntervention === ""
            ? null
            : Number(row.ticksSinceIntervention);
        const error = cpu - predicted;
        const isPostActionPeriod =
            Number.isFinite(ticksSinceIntervention) &&
            ticksSinceIntervention > 0 &&
            ticksSinceIntervention <= POST_ACTION_WINDOW;

        cpuTotal += cpu;
        predictedTotal += predicted;
        batteryTotal += battery;
        tempTotal += temp;
        absErrorTotal += Math.abs(error);
        squaredErrorTotal += error * error;
        minBattery = Math.min(minBattery, battery);
        maxTemp = Math.max(maxTemp, temp);

        if (isPostActionPeriod) {
            addError(postActionErrors, error);

            if (recentInterventionLabel === "RESIZE") {
                addError(postResizeErrors, error);
            } else if (recentInterventionLabel === "MIGRATE") {
                addError(postMigrateErrors, error);
            }
        } else {
            addError(normalPeriodErrors, error);
        }

        if (index > 0) {
            const priorRow = rows[index - 1];
            const priorForecastRaw =
                priorRow.postDecisionPredicted !== undefined && priorRow.postDecisionPredicted !== ""
                    ? priorRow.postDecisionPredicted
                    : priorRow.predicted;
            const causalError = cpu - parseNumber(priorForecastRaw);
            addError(causalErrors, causalError);
            if (isPostActionPeriod) {
                addError(causalPostActionErrors, causalError);
                if (recentInterventionLabel === "RESIZE") {
                    addError(causalPostResizeErrors, causalError);
                } else if (recentInterventionLabel === "MIGRATE") {
                    addError(causalPostMigrateErrors, causalError);
                }
            } else {
                addError(causalNormalErrors, causalError);
            }
        }

        if (battery < LOW_BATTERY_THRESHOLD) {
            batteryCriticalTicks += 1;
            batteryDeficitArea += LOW_BATTERY_THRESHOLD - battery;
            firstLowBatteryTick = firstLowBatteryTick ?? index + 1;
        }

        if (battery <= 0) {
            batteryDepletionTicks += 1;
            firstBatteryDepletionTick = firstBatteryDepletionTick ?? index + 1;
        }

        if (temp > HIGH_TEMP_THRESHOLD) {
            thermalViolationTicks += 1;
        }

        if (cpu >= HIGH_LOAD_THRESHOLD) {
            loadViolationTicks += 1;
        }

        if (
            actionLabel === "MIGRATE" &&
            cpu < HIGH_LOAD_THRESHOLD &&
            predicted < MIGRATE_PREDICTED_THRESHOLD &&
            battery >= LOW_BATTERY_THRESHOLD &&
            temp <= HIGH_TEMP_THRESHOLD
        ) {
            falseMigrationCount += 1;
        }

        if (
            actionLabel === "RESIZE" &&
            cpu < HIGH_LOAD_THRESHOLD &&
            predicted < HIGH_LOAD_THRESHOLD &&
            battery >= LOW_BATTERY_THRESHOLD &&
            temp <= HIGH_TEMP_THRESHOLD
        ) {
            falseResizeCount += 1;
        }

        if (!Object.prototype.hasOwnProperty.call(actionCounts, actionLabel)) {
            actionCounts[actionLabel] = 0;
        }
        actionCounts[actionLabel] += 1;
    }

    const interventionCost = (actionCounts.RESIZE || 0) * 1 + (actionCounts.MIGRATE || 0) * 3;
    const disruptionCost = (actionCounts.RESIZE || 0) * 1 + (actionCounts.MIGRATE || 0) * 5;
    const falseInterventionCount = falseMigrationCount + falseResizeCount;
    const safetyPenalty =
        batteryCriticalTicks * 2 +
        batteryDepletionTicks * 10 +
        thermalViolationTicks * 3 +
        falseInterventionCount;
    const normalPeriodSummary = summarizeErrorBucket(normalPeriodErrors);
    const postActionSummary = summarizeErrorBucket(postActionErrors);
    const postResizeSummary = summarizeErrorBucket(postResizeErrors);
    const postMigrateSummary = summarizeErrorBucket(postMigrateErrors);
    const causalSummary = summarizeErrorBucket(causalErrors);
    const causalNormalSummary = summarizeErrorBucket(causalNormalErrors);
    const causalPostActionSummary = summarizeErrorBucket(causalPostActionErrors);
    const causalPostResizeSummary = summarizeErrorBucket(causalPostResizeErrors);
    const causalPostMigrateSummary = summarizeErrorBucket(causalPostMigrateErrors);

    return {
        tickCount: rows.length,
        avgCpu: round(cpuTotal / rows.length),
        avgPredicted: round(predictedTotal / rows.length),
        predictionMae: round(absErrorTotal / rows.length),
        predictionRmse: round(Math.sqrt(squaredErrorTotal / rows.length)),
        avgBattery: round(batteryTotal / rows.length),
        minBattery: round(minBattery),
        batteryCriticalTicks,
        batteryDepletionTicks,
        firstLowBatteryTick,
        firstBatteryDepletionTick,
        batteryDeficitArea: round(batteryDeficitArea),
        avgTemp: round(tempTotal / rows.length),
        maxTemp: round(maxTemp),
        thermalViolationTicks,
        loadViolationTicks,
        falseMigrationCount,
        falseResizeCount,
        falseInterventionCount,
        actionCounts,
        interventionCost,
        disruptionCost,
        safetyScore: round(100 - (safetyPenalty / rows.length) * 100),
        normalPeriodCount: normalPeriodSummary.count,
        normalPeriodMae: normalPeriodSummary.mae,
        normalPeriodRmse: normalPeriodSummary.rmse,
        postActionPeriodCount: postActionSummary.count,
        postActionPeriodMae: postActionSummary.mae,
        postActionPeriodRmse: postActionSummary.rmse,
        postResizePeriodCount: postResizeSummary.count,
        postResizePeriodMae: postResizeSummary.mae,
        postResizePeriodRmse: postResizeSummary.rmse,
        postMigratePeriodCount: postMigrateSummary.count,
        postMigratePeriodMae: postMigrateSummary.mae,
        postMigratePeriodRmse: postMigrateSummary.rmse,
        causalTickCount: causalSummary.count,
        causalPredictionMae: causalSummary.mae,
        causalPredictionRmse: causalSummary.rmse,
        causalNormalPeriodCount: causalNormalSummary.count,
        causalNormalPeriodMae: causalNormalSummary.mae,
        causalNormalPeriodRmse: causalNormalSummary.rmse,
        causalPostActionPeriodCount: causalPostActionSummary.count,
        causalPostActionPeriodMae: causalPostActionSummary.mae,
        causalPostActionPeriodRmse: causalPostActionSummary.rmse,
        causalPostResizePeriodCount: causalPostResizeSummary.count,
        causalPostResizePeriodMae: causalPostResizeSummary.mae,
        causalPostMigratePeriodCount: causalPostMigrateSummary.count,
        causalPostMigratePeriodMae: causalPostMigrateSummary.mae
    };
}

module.exports = {
    summarizeMetrics
};
