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
const DISABLE_DQN_TRAINING = process.env.DISABLE_DQN_TRAINING === "true";
const FORCE_FALLBACK_POLICY = process.env.FORCE_FALLBACK_POLICY === "true";
const REWARD_MATCH_STRONG_BONUS = Number(process.env.REWARD_MATCH_STRONG_BONUS || 8);
const REWARD_MATCH_WEAK_BONUS = Number(process.env.REWARD_MATCH_WEAK_BONUS || 3);
const REWARD_MISS_PENALTY = Number(process.env.REWARD_MISS_PENALTY || -2);
const IGNORE_LOW_LOAD_BONUS = Number(process.env.IGNORE_LOW_LOAD_BONUS || 2);
const IGNORE_HIGH_LOAD_PENALTY = Number(process.env.IGNORE_HIGH_LOAD_PENALTY || -6);
const RESIZE_ACTION_COST = Number(process.env.RESIZE_ACTION_COST || -2);
const RESIZE_HIGH_LOAD_BONUS = Number(process.env.RESIZE_HIGH_LOAD_BONUS || 4);
const RESIZE_LOW_LOAD_PENALTY = Number(process.env.RESIZE_LOW_LOAD_PENALTY || -4);
const MIGRATE_ACTION_COST = Number(process.env.MIGRATE_ACTION_COST || -5);
const MIGRATE_CRITICAL_BONUS = Number(process.env.MIGRATE_CRITICAL_BONUS || 4);
const MIGRATE_NON_CRITICAL_PENALTY = Number(process.env.MIGRATE_NON_CRITICAL_PENALTY || -6);
const HIGH_LOAD_THRESHOLD = Number(process.env.HIGH_LOAD_THRESHOLD || 75);
const LOW_LOAD_THRESHOLD = Number(process.env.LOW_LOAD_THRESHOLD || 60);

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

    if (FORCE_FALLBACK_POLICY || !model || model.__trainingSteps < MIN_TRAINING_STEPS_FOR_POLICY) {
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
    const { cpu, predicted, battery, temp, action = 0 } = state;
    const loadSignal = Math.max(cpu, predicted);
    const predictionError = Math.abs(cpu - predicted);

    if (battery < 20) {
        return -20;
    }

    if (temp > 75) {
        return -15;
    }

    if (cpu > 85) {
        return -10;
    }

    let reward = 0;

    if (predictionError < 8) {
        reward += REWARD_MATCH_STRONG_BONUS;
    } else if (predictionError < 15) {
        reward += REWARD_MATCH_WEAK_BONUS;
    } else {
        reward += REWARD_MISS_PENALTY;
    }

    if (action === 0) {
        reward += loadSignal < LOW_LOAD_THRESHOLD ? IGNORE_LOW_LOAD_BONUS : 0;
        reward += loadSignal >= HIGH_LOAD_THRESHOLD ? IGNORE_HIGH_LOAD_PENALTY : 0;
    } else if (action === 1) {
        reward += RESIZE_ACTION_COST;
        reward += loadSignal >= HIGH_LOAD_THRESHOLD ? RESIZE_HIGH_LOAD_BONUS : RESIZE_LOW_LOAD_PENALTY;
    } else if (action === 2) {
        reward += MIGRATE_ACTION_COST;
        reward += loadSignal >= HIGH_LOAD_THRESHOLD ? MIGRATE_CRITICAL_BONUS : MIGRATE_NON_CRITICAL_PENALTY;
    }

    return reward;
}

async function trainStep(model, state, action, reward, nextState) {
    if (!model || DISABLE_DQN_TRAINING || FORCE_FALLBACK_POLICY) {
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
