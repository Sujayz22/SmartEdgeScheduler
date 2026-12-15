const fs = require("fs");
const path = require("path");

const METRICS_FILE = process.env.METRICS_LOG_PATH || path.join(process.cwd(), "metrics.csv");
const HEADER = "timestamp,cpu,predicted,battery,temp,action,actionLabel,previousActionLabel,recentInterventionLabel,ticksSinceIntervention\n";

function ensureFile() {
    fs.mkdirSync(path.dirname(METRICS_FILE), { recursive: true });

    if (!fs.existsSync(METRICS_FILE)) {
        fs.writeFileSync(METRICS_FILE, HEADER, "utf8");
    }
}

function logData(data) {
    ensureFile();

    const row = [
        Date.now(),
        data.cpu,
        data.predicted,
        data.battery,
        data.temp,
        data.action,
        data.actionLabel,
        data.previousActionLabel || "NONE",
        data.recentInterventionLabel || "NONE",
        data.ticksSinceIntervention ?? ""
    ].join(",");

    fs.appendFileSync(METRICS_FILE, `${row}\n`, "utf8");
}

module.exports = {
    logData
};
