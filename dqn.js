let tf;
const { createRandomStream, seed } = require("./rng");

try {
    tf = require("@tensorflow/tfjs-node");
} catch (error) {
    tf = require("@tensorflow/tfjs");
}

const ACTIONS = 3;
const MIN_TRAINING_STEPS_FOR_POLICY = Number(process.env.MIN_TRAINING_STEPS_FOR_POLICY || 5);
const INITIAL_EPSILON = Number(process.env.DQN_EPSILON || 0.3);
const MIN_EPSILON = Number(process.env.DQN_MIN_EPSILON || 0.05);
const EPSILON_DECAY = Number(process.env.DQN_EPSILON_DECAY || 0.995);
const GAMMA = Number(process.env.DQN_GAMMA || 0.9);
const DISABLE_DQN_TRAINING = process.env.DISABLE_DQN_TRAINING === "true";
const FORCE_FALLBACK_POLICY = process.env.FORCE_FALLBACK_POLICY === "true";
const FORCE_IGNORE_POLICY = process.env.FORCE_IGNORE_POLICY === "true";
const POLICY_PROFILE = process.env.POLICY_PROFILE || "";
const ACTION_COOLDOWN = Number(process.env.ACTION_COOLDOWN || 3);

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
const BATTERY_CONSERVE_THRESHOLD = Number(process.env.BATTERY_CONSERVE_THRESHOLD || 50);
const BATTERY_WARNING_THRESHOLD = Number(process.env.BATTERY_WARNING_THRESHOLD || 40);
const RESIZE_CPU_THRESHOLD = Number(process.env.RESIZE_CPU_THRESHOLD || 72);
const RESIZE_PREDICTED_THRESHOLD = Number(process.env.RESIZE_PREDICTED_THRESHOLD || 75);
const MIGRATE_CPU_THRESHOLD = Number(process.env.MIGRATE_CPU_THRESHOLD || 90);
const MIGRATE_PREDICTED_THRESHOLD = Number(process.env.MIGRATE_PREDICTED_THRESHOLD || 88);
const CRITICAL_BATTERY_THRESHOLD = Number(process.env.CRITICAL_BATTERY_THRESHOLD || 20);
const CRITICAL_TEMP_THRESHOLD = Number(process.env.CRITICAL_TEMP_THRESHOLD || 75);
const DQN_INPUT_SEED = seed + 201;
const DQN_HIDDEN_SEED = seed + 202;
const DQN_OUTPUT_SEED = seed + 203;
const policyRandom = createRandomStream((seed + 0x2c9277b5) >>> 0);

let currentEpsilon = INITIAL_EPSILON;
let lastActionTick = -ACTION_COOLDOWN;

function clampState(state) {
    return state.map((value) => Number(Number.isFinite(value) ? value : 0));
}

function getFallbackAction(state) {
    const [cpu, predicted, battery, temp] = clampState(state);

    if (isCriticalState(cpu, predicted, battery, temp)) {
        return 2;
    }

    if (shouldResize(cpu, predicted)) {
        return 1;
    }

    return 0;
}

function getHpaLikeAction(state) {
    const [cpu, predicted] = clampState(state);
    const loadSignal = Math.max(cpu, predicted);

    return loadSignal >= HIGH_LOAD_THRESHOLD ? 1 : 0;
}

function getConservativeHeuristicAction(state) {
    const [cpu, predicted, battery, temp] = clampState(state);
    const loadSignal = Math.max(cpu, predicted);
    const batterySafeForIntervention = battery >= BATTERY_WARNING_THRESHOLD;

    if (battery < CRITICAL_BATTERY_THRESHOLD || temp > CRITICAL_TEMP_THRESHOLD) {
        return 2;
    }

    if (
        batterySafeForIntervention &&
        cpu >= MIGRATE_CPU_THRESHOLD &&
        predicted >= MIGRATE_PREDICTED_THRESHOLD
    ) {
        return 2;
    }

    if (batterySafeForIntervention && loadSignal >= HIGH_LOAD_THRESHOLD) {
        return 1;
    }

    return 0;
}

function chooseProfileAction(profile, state) {
    if (profile === "no_action") {
        return 0;
    }

    if (profile === "hpa_like") {
        return getHpaLikeAction(state);
    }

    if (profile === "conservative_heuristic") {
        return getConservativeHeuristicAction(state);
    }

    return null;
}

function isCriticalState(cpu, predicted, battery, temp) {
    return (
        battery < CRITICAL_BATTERY_THRESHOLD ||
        temp > CRITICAL_TEMP_THRESHOLD ||
        cpu >= MIGRATE_CPU_THRESHOLD ||
        predicted >= MIGRATE_PREDICTED_THRESHOLD
    );
}

function shouldResize(cpu, predicted) {
    return cpu >= RESIZE_CPU_THRESHOLD || predicted >= RESIZE_PREDICTED_THRESHOLD;
}

function normalizeChosenAction(rawAction, state) {
    const [cpu, predicted, battery, temp] = clampState(state);
    // Actions consume battery in the simulator and can add heat. At a critical
    // battery or thermal state, reject every intervention to enforce a hard
    // state/action constraint; remediation requires a separate safe mechanism.
    if (battery < CRITICAL_BATTERY_THRESHOLD || temp > CRITICAL_TEMP_THRESHOLD) {
        return 0;
    }
    const critical = isCriticalState(cpu, predicted, battery, temp);
    const resizeAllowed = shouldResize(cpu, predicted);

    if (rawAction === 2) {
        if (critical) {
            return 2;
        }

        return resizeAllowed ? 1 : 0;
    }

    if (rawAction === 1) {
        return resizeAllowed ? 1 : 0;
    }

    if (critical) {
        return 2;
    }

    return 0;
}

function createDQN() {
    const model = tf.sequential();

    model.add(tf.layers.dense({
        units: 24,
        inputShape: [4],
        activation: "relu",
        kernelInitializer: tf.initializers.glorotUniform({ seed: DQN_INPUT_SEED })
    }));
    model.add(tf.layers.dense({
        units: 24,
        activation: "relu",
        kernelInitializer: tf.initializers.glorotUniform({ seed: DQN_HIDDEN_SEED })
    }));
    model.add(tf.layers.dense({
        units: ACTIONS,
        kernelInitializer: tf.initializers.glorotUniform({ seed: DQN_OUTPUT_SEED })
    }));

    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: "meanSquaredError"
    });

    model.__trainingSteps = 0;
    return model;
}

function chooseAction(model, state, tick = 0) {
    if (FORCE_IGNORE_POLICY) {
        return 0;
    }

    const normalizedState = clampState(state);
    const profileAction = chooseProfileAction(POLICY_PROFILE, normalizedState);

    if (profileAction !== null) {
        return applyActionCooldown(normalizeChosenAction(profileAction, normalizedState), tick);
    }

    if (FORCE_FALLBACK_POLICY || !model || model.__trainingSteps < MIN_TRAINING_STEPS_FOR_POLICY) {
        const fallback = normalizeChosenAction(getFallbackAction(normalizedState), normalizedState);

        return applyActionCooldown(fallback, tick);
    }

    currentEpsilon = Math.max(MIN_EPSILON, currentEpsilon * EPSILON_DECAY);

    if (policyRandom() < currentEpsilon) {
        const exploratoryAction = normalizeChosenAction(Math.floor(policyRandom() * ACTIONS), normalizedState);
        return applyActionCooldown(exploratoryAction, tick);
    }

    const rawAction = tf.tidy(() => {
        const qs = model.predict(tf.tensor2d([normalizedState]));
        const values = Array.from(qs.dataSync());
        const maxValue = Math.max(...values);
        return values.indexOf(maxValue);
    });
    const gatedAction = normalizeChosenAction(rawAction, normalizedState);

    return applyActionCooldown(gatedAction, tick);
}

function applyActionCooldown(action, tick) {
    if (action !== 0 && (tick - lastActionTick) < ACTION_COOLDOWN) {
        return 0;
    }

    if (action !== 0) {
        lastActionTick = tick;
    }

    return action;
}

function getReward(state) {
    const { cpu, predicted, battery, temp, action = 0 } = state;
    const loadSignal = Math.max(cpu, predicted);
    const predictionError = Math.abs(cpu - predicted);

    if (battery < CRITICAL_BATTERY_THRESHOLD) {
        return -20;
    }

    if (temp > CRITICAL_TEMP_THRESHOLD) {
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

    // Battery preservation signal
    reward += (battery / 100) * 2;

    if (action === 0) {
        reward += loadSignal < LOW_LOAD_THRESHOLD ? IGNORE_LOW_LOAD_BONUS : 0;
        reward += loadSignal >= HIGH_LOAD_THRESHOLD ? IGNORE_HIGH_LOAD_PENALTY : 0;

        if (battery > BATTERY_CONSERVE_THRESHOLD) {
            reward += 3;
        }
    } else if (action === 1) {
        reward += RESIZE_ACTION_COST;
        reward += loadSignal >= HIGH_LOAD_THRESHOLD ? RESIZE_HIGH_LOAD_BONUS : RESIZE_LOW_LOAD_PENALTY;

        if (battery < BATTERY_WARNING_THRESHOLD) {
            reward -= 4;
        }

        if (!shouldResize(cpu, predicted)) {
            reward -= 6;
        }
    } else if (action === 2) {
        reward += MIGRATE_ACTION_COST;
        reward += isCriticalState(cpu, predicted, battery, temp)
            ? MIGRATE_CRITICAL_BONUS
            : MIGRATE_NON_CRITICAL_PENALTY;

        if (battery < BATTERY_WARNING_THRESHOLD) {
            reward -= 4;
        }

        if (!isCriticalState(cpu, predicted, battery, temp)) {
            reward -= 8;
        }
    }

    return reward;
}

function resetPolicyState() {
    currentEpsilon = INITIAL_EPSILON;
    lastActionTick = -ACTION_COOLDOWN;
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
    getConservativeHeuristicAction,
    getHpaLikeAction,
    getReward,
    resetPolicyState,
    trainStep
};
