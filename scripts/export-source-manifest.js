const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const FILES = [
    ".gitignore", "package.json", "package-lock.json", "actions.js", "controller.js",
    "dqn.js", "logger.js", "lstm.js", "metrics.js", "rng.js",
    "scripts/export-exogenous-traces.js", "scripts/export-source-manifest.js", "scripts/run-artifact.js", "scripts/run-comparison.js",
    "scripts/run-multi-seed-report.js", "scripts/run-assumption-sensitivity.js",
    "scripts/summarize-assumption-sensitivity.js", "scripts/analyze-paired-results.py",
    "scripts/compare-reproduction.py", "scripts/metrics-summary.js",
    "scripts/export-codef-windows.js", "scripts/run-publication-experiments.js",
    "scripts/render-manuscript-figures.py",
    "placement-prototype/scoring.js", "placement-prototype/decision-engine.js",
    "placement-prototype/adaptive-rescheduler.js", "placement-prototype/benchmark/run-kind-suite.js",
    "artifacts/IEEE_PAPER.tex", "artifacts/IEEE_REFERENCES.bib", "artifacts/REPRODUCIBILITY.md",
    "artifacts/LITERATURE_REVIEW.md", "artifacts/EVALUATION_VS_LITERATURE.md",
    "artifacts/reproduction/INDEPENDENT_REPRODUCTION.md"
];

function sha256(file) {
    return crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, file))).digest("hex");
}

const manifest = {
    schema: "smart-edge-scheduler.source-manifest.v1",
    generatedAt: new Date().toISOString(),
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    files: FILES.map((file) => ({ path: file, sha256: sha256(file) }))
};
fs.writeFileSync(path.join(ROOT, "artifacts", "source-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`[source-manifest] Hashed ${FILES.length} source and protocol files.`);
