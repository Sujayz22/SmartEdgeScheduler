const assert = require("node:assert/strict");
const test = require("node:test");
const { createRandomStream, random } = require("../rng");

test("named random streams are independent from the shared process stream", () => {
    const firstStream = createRandomStream(20261117);
    const secondStream = createRandomStream(20261117);
    const expected = Array.from({ length: 8 }, () => firstStream());

    for (let index = 0; index < 100; index += 1) {
        random();
    }

    assert.deepEqual(Array.from({ length: 8 }, () => secondStream()), expected);
});
