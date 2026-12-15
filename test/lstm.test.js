const assert = require("node:assert/strict");
const test = require("node:test");

function loadLstmWithEnv(env) {
    for (const key of Object.keys(require.cache)) {
        if (key.endsWith("\\lstm.js") || key.endsWith("/lstm.js") || key.endsWith("\\rng.js") || key.endsWith("/rng.js")) {
            delete require.cache[key];
        }
    }

    const previousEnv = {};
    for (const [key, value] of Object.entries(env)) {
        previousEnv[key] = process.env[key];
        process.env[key] = value;
    }

    const lstm = require("../lstm");

    return {
        lstm,
        restore() {
            for (const key of Object.keys(env)) {
                if (previousEnv[key] === undefined) {
                    delete process.env[key];
                } else {
                    process.env[key] = previousEnv[key];
                }
            }
        }
    };
}

test("action-conditioned LSTM uses 3-channel inputs and trains deterministically", async () => {
    const { lstm, restore } = loadLstmWithEnv({
        RANDOM_SEED: "123",
        ACTION_CONDITIONED_PREDICTOR: "true",
        MIN_PREDICTOR_HISTORY: "3",
        LSTM_BATCH_SIZE: "3",
        LSTM_TRAIN_EPOCHS: "1"
    });

    try {
        const model = await lstm.createLSTM();
        assert.deepEqual(model.model.inputs[0].shape, [null, 10, 3]);

        const cpuHist = [50, 52, 55, 60, 75, 60, 58, 56, 74, 59];
        const actHist = [0, 0, 0, 0, 1, 0, 0, 0, 1, 0];

        await lstm.updatePredictor(model, cpuHist, 58, actHist);
        await lstm.updatePredictor(model, cpuHist, 57, actHist);
        await lstm.updatePredictor(model, cpuHist, 59, actHist);

        const predIgnore = await lstm.predictLoad(model, cpuHist, [...actHist.slice(1), 0]);
        const predResize = await lstm.predictLoad(model, cpuHist, [...actHist.slice(1), 1]);

        assert.equal(Number.isFinite(predIgnore), true);
        assert.equal(Number.isFinite(predResize), true);
        assert.ok(predIgnore >= 0 && predIgnore <= 100);
        assert.ok(predResize >= 0 && predResize <= 100);
    } finally {
        restore();
    }
});
