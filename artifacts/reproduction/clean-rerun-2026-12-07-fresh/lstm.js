let tf;
const { createRandomStream, seed } = require("./rng");

try {
    tf = require("@tensorflow/tfjs-node");
} catch (error) {
    tf = require("@tensorflow/tfjs");
}

const HISTORY_WINDOW = Number(process.env.HISTORY_WINDOW || 10);
const PREDICTION_CLAMP_MIN = 0;
const PREDICTION_CLAMP_MAX = 100;
const MIN_TRAINING_SAMPLES = Number(process.env.MIN_PREDICTOR_HISTORY || 6);
const LSTM_UNITS = Number(process.env.LSTM_UNITS || 32);
const LSTM_LEARNING_RATE = Number(process.env.LSTM_LEARNING_RATE || 0.01);
const REPLAY_BUFFER_SIZE = Number(process.env.LSTM_REPLAY_BUFFER || 64);
const TRAIN_BATCH_SIZE = Number(process.env.LSTM_BATCH_SIZE || 16);
const TRAIN_EPOCHS = Number(process.env.LSTM_TRAIN_EPOCHS || 3);
const FORCE_MOVING_AVERAGE_PREDICTOR = process.env.FORCE_MOVING_AVERAGE_PREDICTOR === "true";
const DISABLE_LSTM_TRAINING = process.env.DISABLE_LSTM_TRAINING === "true";
const LSTM_KERNEL_SEED = seed + 101;
const LSTM_RECURRENT_SEED = seed + 102;
const LSTM_DENSE_SEED = seed + 103;
const predictorRandom = createRandomStream((seed + 0x6a09e667) >>> 0);

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

async function createLSTM() {
    if (FORCE_MOVING_AVERAGE_PREDICTOR) {
        return { model: null, observedTicks: 0, replayBuffer: [] };
    }

    const model = tf.sequential();

    model.add(tf.layers.lstm({
        units: LSTM_UNITS,
        inputShape: [HISTORY_WINDOW, 1],
        returnSequences: false,
        kernelInitializer: tf.initializers.glorotUniform({ seed: LSTM_KERNEL_SEED }),
        recurrentInitializer: tf.initializers.orthogonal({ seed: LSTM_RECURRENT_SEED })
    }));

    model.add(tf.layers.dense({
        units: 1,
        kernelInitializer: tf.initializers.glorotUniform({ seed: LSTM_DENSE_SEED })
    }));

    model.compile({
        optimizer: tf.train.adam(LSTM_LEARNING_RATE),
        loss: "meanSquaredError"
    });

    return { model, observedTicks: 0, replayBuffer: [] };
}

function normalizeHistory(history) {
    const normalizedHistory = history.slice(-HISTORY_WINDOW);

    return normalizedHistory.length === HISTORY_WINDOW
        ? normalizedHistory
        : Array(HISTORY_WINDOW - normalizedHistory.length).fill(50).concat(normalizedHistory);
}

function movingAverage(history) {
    return history.reduce((sum, value) => sum + value, 0) / history.length;
}

function sampleBatch(buffer, batchSize) {
    if (buffer.length <= batchSize) {
        return buffer;
    }

    const sampled = [];
    const indices = new Set();

    while (sampled.length < batchSize) {
        const index = Math.floor(predictorRandom() * buffer.length);
        if (!indices.has(index)) {
            indices.add(index);
            sampled.push(buffer[index]);
        }
    }

    return sampled;
}

async function updatePredictor(model, history, targetCpu) {
    if (!model || !model.model || !Number.isFinite(targetCpu)) {
        return;
    }

    model.observedTicks = (model.observedTicks || 0) + 1;

    if (DISABLE_LSTM_TRAINING || FORCE_MOVING_AVERAGE_PREDICTOR) {
        return;
    }

    const paddedHistory = normalizeHistory(history);
    model.replayBuffer.push({
        input: paddedHistory.map((value) => value / 100),
        target: targetCpu / 100
    });

    if (model.replayBuffer.length > REPLAY_BUFFER_SIZE) {
        model.replayBuffer.shift();
    }

    if (model.replayBuffer.length < MIN_TRAINING_SAMPLES) {
        return;
    }

    const batch = sampleBatch(model.replayBuffer, TRAIN_BATCH_SIZE);
    const xData = batch.map((sample) => sample.input.map((value) => [value]));
    const yData = batch.map((sample) => [sample.target]);

    const x = tf.tensor3d(xData);
    const y = tf.tensor2d(yData);

    try {
        await model.model.fit(x, y, {
            epochs: TRAIN_EPOCHS,
            verbose: 0
        });
    } finally {
        x.dispose();
        y.dispose();
    }
}

async function predictLoad(model, history) {
    const paddedHistory = normalizeHistory(history);
    const fallback = movingAverage(paddedHistory);

    if (!model || !model.model || FORCE_MOVING_AVERAGE_PREDICTOR) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    if ((model.observedTicks || 0) < MIN_TRAINING_SAMPLES) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    const scaled = paddedHistory.map((value) => value / 100);
    const x = tf.tensor3d([scaled.map((value) => [value])]);

    try {
        const prediction = model.model.predict(x);
        const raw = prediction.dataSync()[0] * 100;
        prediction.dispose();

        const blended = (raw * 0.75) + (fallback * 0.25);
        return clamp(Number(blended.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    } finally {
        x.dispose();
    }
}

module.exports = {
    createLSTM,
    predictLoad,
    updatePredictor
};
