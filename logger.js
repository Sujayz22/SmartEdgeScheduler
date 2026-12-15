const fs = require("fs");
const path = require("path");

const METRICS_FILE = process.env.METRICS_LOG_PATH || path.join(process.cwd(), "metrics.csv");
const ACTION_CONDITIONED_PREDICTOR = process.env.ACTION_CONDITIONED_PREDICTOR === "true";
const BASE_COLUMNS = "timestamp,cpu,predicted,battery,temp,action,actionLabel,previousActionLabel,recentInterventionLabel,ticksSinceIntervention";
const HEADER = ACTION_CONDITIONED_PREDICTOR
    ? `${BASE_COLUMNS},postDecisionPredicted\n`
    : `${BASE_COLUMNS}\n`;

function ensureFile() {
    fs.mkdirSync(path.dirname(METRICS_FILE), { recursive: true });

    if (!fs.existsSync(METRICS_FILE)) {
        fs.writeFileSync(METRICS_FILE, HEADER, "utf8");
    }
}

function logData(data) {
    ensureFile();

    const fields = [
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
    ];
    if (ACTION_CONDITIONED_PREDICTOR) {
        fields.push(data.postDecisionPredicted ?? "");
    }
    const row = fields.join(",");

    fs.appendFileSync(METRICS_FILE, `${row}\n`, "utf8");
}

module.exports = {
    logData
};
