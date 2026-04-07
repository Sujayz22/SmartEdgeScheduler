let tf;
const { random, randomInt } = require("./rng");

try {
    tf = require("@tensorflow/tfjs-node");
} catch (error) {
    tf = require("@tensorflow/tfjs");
}

const ACTIONS = 3;
const MIN_TRAINING_STEPS_FOR_POLICY = Number(process.env.MIN_TRAINING_STEPS_FOR_POLICY || 5);
const DEFAULT_EPSILON = Number(process.env.DQN_EPSILON || 0.1);
const GAMMA = Number(process.env.DQN_GAMMA || 0.9);

function clampState(state) {
    return state.map((value) => Number(Number.isFinite(value) ? value : 0));
}

function getFallbackAction(state) {
    const [cpu, predicted, battery, temp] = clampState(state);

    if (battery < 20) {
        return 2;
    }

    if (temp > 75) {
        return 2;
    }

    if (predicted > 80 || cpu > 85) {
        return 1;
    }

    return 0;
}

function createDQN() {
    const model = tf.sequential();

    model.add(tf.layers.dense({ units: 24, inputShape: [4], activation: "relu" }));
    model.add(tf.layers.dense({ units: 24, activation: "relu" }));
    model.add(tf.layers.dense({ units: ACTIONS }));

    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: "meanSquaredError"
    });

    model.__trainingSteps = 0;
    return model;
}

function chooseAction(model, state, epsilon = DEFAULT_EPSILON) {
    const normalizedState = clampState(state);

    if (!model || model.__trainingSteps < MIN_TRAINING_STEPS_FOR_POLICY) {
        return getFallbackAction(normalizedState);
    }

    if (random() < epsilon) {
        return randomInt(ACTIONS);
    }

    return tf.tidy(() => {
        const qs = model.predict(tf.tensor2d([normalizedState]));
        const values = Array.from(qs.dataSync());
        const maxValue = Math.max(...values);
        return values.indexOf(maxValue);
    });
}

function getReward(state) {
    const { cpu, predicted, battery, temp } = state;

    if (battery < 20) {
        return -20;
    }

    if (temp > 75) {
        return -15;
    }

    if (cpu > 85) {
        return -10;
    }

    if (Math.abs(cpu - predicted) < 10) {
        return 10;
    }

    return 2;
}

async function trainStep(model, state, action, reward, nextState) {
    if (!model) {
        return;
    }

    const normalizedState = clampState(state);
    const normalizedNextState = clampState(nextState);

    const currentQ = tf.tidy(() => {
        const prediction = model.predict(tf.tensor2d([normalizedState]));
        return Array.from(prediction.dataSync());
    });

    const nextMax = tf.tidy(() => {
        const prediction = model.predict(tf.tensor2d([normalizedNextState]));
        return Math.max(...Array.from(prediction.dataSync()));
    });

    const targetQ = [...currentQ];
    targetQ[action] = reward + GAMMA * nextMax;

    const x = tf.tensor2d([normalizedState]);
    const y = tf.tensor2d([targetQ]);

    try {
        await model.fit(x, y, {
            epochs: 1,
            verbose: 0
        });
        model.__trainingSteps = (model.__trainingSteps || 0) + 1;
    } finally {
        x.dispose();
        y.dispose();
    }
}

module.exports = {
    ACTIONS,
    createDQN,
    chooseAction,
    getFallbackAction,
    getReward,
    trainStep
};
