const assert = require("node:assert/strict");
const test = require("node:test");

function loadDqnWithEnv(env) {
    for (const key of Object.keys(require.cache)) {
        if (key.endsWith("\\dqn.js") || key.endsWith("/dqn.js") || key.endsWith("\\rng.js") || key.endsWith("/rng.js")) {
            delete require.cache[key];
        }
    }

    const previousEnv = {};
    for (const [key, value] of Object.entries(env)) {
        previousEnv[key] = process.env[key];
        process.env[key] = value;
    }

    const dqn = require("../dqn");

    return {
        dqn,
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

test("epsilon exploration uses the safety mask in low-load states", () => {
    const { dqn, restore } = loadDqnWithEnv({
        RANDOM_SEED: "99",
        DQN_EPSILON: "1",
        DQN_MIN_EPSILON: "1",
        MIN_TRAINING_STEPS_FOR_POLICY: "0"
    });

    try {
        dqn.resetPolicyState();
        const model = { __trainingSteps: 999 };
        const actions = Array.from({ length: 20 }, (_, tick) =>
            dqn.chooseAction(model, [45, 50, 100, 30], tick + 1)
        );

        assert.deepEqual(actions, Array(20).fill(0));
    } finally {
        restore();
    }
});

test("non-ignore actions still respect cooldown after masking", () => {
    const { dqn, restore } = loadDqnWithEnv({
        RANDOM_SEED: "99",
        FORCE_FALLBACK_POLICY: "true",
        ACTION_COOLDOWN: "3"
    });

    try {
        dqn.resetPolicyState();
        assert.equal(dqn.chooseAction(null, [95, 80, 100, 30], 1), 2);
        assert.equal(dqn.chooseAction(null, [95, 80, 100, 30], 2), 0);
        assert.equal(dqn.chooseAction(null, [95, 80, 100, 30], 4), 2);
    } finally {
        restore();
    }
});

test("hpa-like profile resizes on high load and never migrates", () => {
    const { dqn, restore } = loadDqnWithEnv({
        POLICY_PROFILE: "hpa_like",
        ACTION_COOLDOWN: "1"
    });

    try {
        dqn.resetPolicyState();
        assert.equal(dqn.chooseAction(null, [80, 70, 100, 30], 1), 1);
        assert.equal(dqn.chooseAction(null, [95, 95, 100, 30], 2), 1);
        assert.equal(dqn.chooseAction(null, [45, 50, 100, 30], 3), 0);
    } finally {
        restore();
    }
});

test("conservative heuristic avoids intervention at critical battery or temperature", () => {
    const { dqn, restore } = loadDqnWithEnv({
        POLICY_PROFILE: "conservative_heuristic",
        ACTION_COOLDOWN: "1"
    });

    try {
        dqn.resetPolicyState();
        assert.equal(dqn.chooseAction(null, [80, 78, 35, 30], 1), 0);
        assert.equal(dqn.chooseAction(null, [80, 78, 50, 30], 2), 1);
        assert.equal(dqn.chooseAction(null, [50, 50, 10, 30], 3), 0);
        assert.equal(dqn.chooseAction(null, [95, 95, 100, 76], 4), 0);
    } finally {
        restore();
    }
});

test("learned and fallback actions are masked in critical battery and thermal states", () => {
    const { dqn, restore } = loadDqnWithEnv({
        RANDOM_SEED: "99",
        FORCE_FALLBACK_POLICY: "true",
        ACTION_COOLDOWN: "1"
    });

    try {
        dqn.resetPolicyState();
        assert.equal(dqn.chooseAction(null, [95, 95, 19, 30], 1), 0);
        assert.equal(dqn.chooseAction(null, [95, 95, 100, 76], 2), 0);
        assert.equal(dqn.chooseAction(null, [95, 95, 100, 75], 3), 2);
    } finally {
        restore();
    }
});
