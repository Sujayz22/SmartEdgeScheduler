const path = require("path");
const { spawn } = require("child_process");

const PROJECT_ROOT = path.resolve(__dirname, "..");

function main() {
    const child = spawn("node", [path.join("scripts", "run-comparison.js")], {
        cwd: PROJECT_ROOT,
        env: {
            ...process.env,
            LEFT_VARIANT: "predictor_only",
            RIGHT_VARIANT: "baseline",
            COMPARISON_LABEL:
                process.env.COMPARISON_LABEL ||
                `seed-${process.env.RANDOM_SEED || "42"}_ticks-${process.env.MAX_TICKS || "120"}_predictor-only-vs-baseline`
        },
        stdio: "inherit"
    });

    child.on("exit", (code) => {
        process.exitCode = code || 0;
    });

    child.on("error", (error) => {
        console.error(`[predictor-ablation] Failed: ${error.stack || error.message}`);
        process.exitCode = 1;
    });
}

main();
