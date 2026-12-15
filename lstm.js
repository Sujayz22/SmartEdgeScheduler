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
const ACTION_CONDITIONED_PREDICTOR = process.env.ACTION_CONDITIONED_PREDICTOR === "true";
const FEATURE_COUNT = ACTION_CONDITIONED_PREDICTOR ? 3 : 1;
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
        inputShape: [HISTORY_WINDOW, FEATURE_COUNT],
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

function normalizeHistory(history, fillValue = 50) {
    const normalizedHistory = history.slice(-HISTORY_WINDOW);

    return normalizedHistory.length === HISTORY_WINDOW
        ? normalizedHistory
        : Array(HISTORY_WINDOW - normalizedHistory.length).fill(fillValue).concat(normalizedHistory);
}

function encodeSequence(cpuHistory, actionHistory = []) {
    const paddedCpu = normalizeHistory(cpuHistory, 50);
    if (!ACTION_CONDITIONED_PREDICTOR) {
        return paddedCpu.map((value) => [value / 100]);
    }

    const paddedActions = normalizeHistory(actionHistory, 0);
    return paddedCpu.map((value, index) => {
        const action = paddedActions[index];
        return [value / 100, action === 1 ? 1 : 0, action === 2 ? 1 : 0];
    });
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

async function updatePredictor(model, history, targetCpu, actionHistory = []) {
    if (!model || !model.model || !Number.isFinite(targetCpu)) {
        return;
    }

    model.observedTicks = (model.observedTicks || 0) + 1;

    if (DISABLE_LSTM_TRAINING || FORCE_MOVING_AVERAGE_PREDICTOR) {
        return;
    }

    model.replayBuffer.push({
        input: encodeSequence(history, actionHistory),
        target: targetCpu / 100
    });

    if (model.replayBuffer.length > REPLAY_BUFFER_SIZE) {
        model.replayBuffer.shift();
    }

    if (model.replayBuffer.length < MIN_TRAINING_SAMPLES) {
        return;
    }

    const batch = sampleBatch(model.replayBuffer, TRAIN_BATCH_SIZE);
    const xData = batch.map((sample) => sample.input);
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

async function predictLoad(model, history, actionHistory = []) {
    const paddedHistory = normalizeHistory(history);
    const fallback = movingAverage(paddedHistory);

    if (!model || !model.model || FORCE_MOVING_AVERAGE_PREDICTOR) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    if ((model.observedTicks || 0) < MIN_TRAINING_SAMPLES) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    const encoded = encodeSequence(paddedHistory, actionHistory);
    const x = tf.tensor3d([encoded]);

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
