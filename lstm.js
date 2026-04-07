let tf;

try {
    tf = require("@tensorflow/tfjs-node");
} catch (error) {
    tf = require("@tensorflow/tfjs");
}

const HISTORY_WINDOW = Number(process.env.HISTORY_WINDOW || 10);
const PREDICTION_CLAMP_MIN = 0;
const PREDICTION_CLAMP_MAX = 100;
const MIN_TRAINING_STEPS_FOR_PREDICTION = Number(process.env.MIN_LSTM_TRAINING_STEPS || 5);
const LSTM_TRAINING_EPOCHS = Number(process.env.LSTM_TRAINING_EPOCHS || 1);

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

async function createLSTM() {
    const model = tf.sequential();

    model.add(
        tf.layers.lstm({
            units: 16,
            inputShape: [HISTORY_WINDOW, 1],
            returnSequences: false
        })
    );
    model.add(tf.layers.dense({ units: 8, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1 }));

    model.compile({
        optimizer: "adam",
        loss: "meanSquaredError"
    });

    model.__trainingSteps = 0;
    return model;
}

function normalizeHistory(history) {
    const normalizedHistory = history.slice(-HISTORY_WINDOW);

    return normalizedHistory.length === HISTORY_WINDOW
        ? normalizedHistory
        : Array(HISTORY_WINDOW - normalizedHistory.length).fill(50).concat(normalizedHistory);
}

async function updatePredictor(model, history, targetCpu) {
    if (!model || !Number.isFinite(targetCpu)) {
        return;
    }

    const paddedHistory = normalizeHistory(history);
    const input = tf.tensor3d([paddedHistory.map((value) => [value / 100])], [1, HISTORY_WINDOW, 1]);
    const output = tf.tensor2d([[clamp(targetCpu / 100, 0, 1)]], [1, 1]);

    try {
        await model.fit(input, output, {
            epochs: LSTM_TRAINING_EPOCHS,
            verbose: 0
        });
        model.__trainingSteps = (model.__trainingSteps || 0) + 1;
    } finally {
        input.dispose();
        output.dispose();
    }
}

async function predictLoad(model, history) {
    const paddedHistory = normalizeHistory(history);
    const fallback = paddedHistory.reduce((sum, value) => sum + value, 0) / paddedHistory.length;

    if (!model || (model.__trainingSteps || 0) < MIN_TRAINING_STEPS_FOR_PREDICTION) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    const input = tf.tensor3d([paddedHistory.map((value) => [value / 100])], [1, HISTORY_WINDOW, 1]);
    const prediction = model.predict(input);
    const raw = Array.isArray(prediction)
        ? prediction[0].dataSync()[0]
        : prediction.dataSync()[0];

    input.dispose();
    if (Array.isArray(prediction)) {
        prediction.forEach((tensor) => tensor.dispose());
    } else {
        prediction.dispose();
    }

    const blended = Number.isFinite(raw) ? ((raw * 100) + fallback) / 2 : fallback;
    return clamp(Number(blended.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
}

module.exports = {
    createLSTM,
    predictLoad,
    updatePredictor
};
