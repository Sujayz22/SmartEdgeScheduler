const fs = require("fs");

function parseNumber(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
}

function round(value) {
    return Number(value.toFixed(4));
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
            avgTemp: 0,
            actionCounts: {
                IGNORE: 0,
                RESIZE: 0,
                MIGRATE: 0
            }
        };
    }

    let cpuTotal = 0;
    let predictedTotal = 0;
    let batteryTotal = 0;
    let tempTotal = 0;
    let absErrorTotal = 0;
    let squaredErrorTotal = 0;
    let minBattery = Number.POSITIVE_INFINITY;

    const actionCounts = {
        IGNORE: 0,
        RESIZE: 0,
        MIGRATE: 0
    };

    for (const row of rows) {
        const cpu = parseNumber(row.cpu);
        const predicted = parseNumber(row.predicted);
        const battery = parseNumber(row.battery);
        const temp = parseNumber(row.temp);
        const actionLabel = row.actionLabel || "UNKNOWN";
        const error = cpu - predicted;

        cpuTotal += cpu;
        predictedTotal += predicted;
        batteryTotal += battery;
        tempTotal += temp;
        absErrorTotal += Math.abs(error);
        squaredErrorTotal += error * error;
        minBattery = Math.min(minBattery, battery);

        if (!Object.prototype.hasOwnProperty.call(actionCounts, actionLabel)) {
            actionCounts[actionLabel] = 0;
        }
        actionCounts[actionLabel] += 1;
    }

    const interventionCost = (actionCounts.RESIZE || 0) * 1 + (actionCounts.MIGRATE || 0) * 3;

    return {
        tickCount: rows.length,
        avgCpu: round(cpuTotal / rows.length),
        avgPredicted: round(predictedTotal / rows.length),
        predictionMae: round(absErrorTotal / rows.length),
        predictionRmse: round(Math.sqrt(squaredErrorTotal / rows.length)),
        avgBattery: round(batteryTotal / rows.length),
        minBattery: round(minBattery),
        avgTemp: round(tempTotal / rows.length),
        actionCounts,
        interventionCost
    };
}

module.exports = {
    summarizeMetrics
};
