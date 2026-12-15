function normalizeSeed(value) {
    if (value === undefined || value === null || value === "") {
        return 1337;
    }

    const numericSeed = Number(value);
    if (Number.isFinite(numericSeed)) {
        return (numericSeed >>> 0) || 1337;
    }

    let hash = 2166136261;
    for (const character of String(value)) {
        hash ^= character.charCodeAt(0);
        hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0;
}

function createMulberry32(seed) {
    let state = seed >>> 0;

    return function next() {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

const seed = normalizeSeed(process.env.RANDOM_SEED);
const nextRandom = createMulberry32(seed);

function random() {
    return nextRandom();
}

function randomInt(maxExclusive) {
    if (!Number.isFinite(maxExclusive) || maxExclusive <= 0) {
        return 0;
    }

    return Math.floor(random() * maxExclusive);
}

function createRandomStream(streamSeed) {
    return createMulberry32(normalizeSeed(streamSeed));
}

module.exports = {
    random,
    randomInt,
    seed,
    createRandomStream
};
