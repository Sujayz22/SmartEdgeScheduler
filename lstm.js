const HISTORY_WINDOW = Number(process.env.HISTORY_WINDOW || 10);
const PREDICTION_CLAMP_MIN = 0;
const PREDICTION_CLAMP_MAX = 100;
const MIN_REGRESSION_POINTS = Number(process.env.MIN_PREDICTOR_HISTORY || 6);
const PREDICTOR_PERIOD_DIVISOR = Number(process.env.PREDICTOR_PERIOD_DIVISOR || 3);
const RIDGE_LAMBDA = Number(process.env.PREDICTOR_RIDGE_LAMBDA || 0.25);
const FORCE_MOVING_AVERAGE_PREDICTOR = process.env.FORCE_MOVING_AVERAGE_PREDICTOR === "true";

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

async function createLSTM() {
    return {
        observedTicks: 0
    };
}

function normalizeHistory(history) {
    const normalizedHistory = history.slice(-HISTORY_WINDOW);

    return normalizedHistory.length === HISTORY_WINDOW
        ? normalizedHistory
        : Array(HISTORY_WINDOW - normalizedHistory.length).fill(50).concat(normalizedHistory);
}

function solveLinearSystem(matrix, vector) {
    const size = vector.length;
    const augmented = matrix.map((row, rowIndex) => [...row, vector[rowIndex]]);

    for (let pivot = 0; pivot < size; pivot += 1) {
        let pivotRow = pivot;
        for (let row = pivot + 1; row < size; row += 1) {
            if (Math.abs(augmented[row][pivot]) > Math.abs(augmented[pivotRow][pivot])) {
                pivotRow = row;
            }
        }

        if (Math.abs(augmented[pivotRow][pivot]) < 1e-8) {
            return null;
        }

        if (pivotRow !== pivot) {
            [augmented[pivot], augmented[pivotRow]] = [augmented[pivotRow], augmented[pivot]];
        }

        const pivotValue = augmented[pivot][pivot];
        for (let column = pivot; column <= size; column += 1) {
            augmented[pivot][column] /= pivotValue;
        }

        for (let row = 0; row < size; row += 1) {
            if (row === pivot) {
                continue;
            }

            const factor = augmented[row][pivot];
            for (let column = pivot; column <= size; column += 1) {
                augmented[row][column] -= factor * augmented[pivot][column];
            }
        }
    }

    return augmented.map((row) => row[size]);
}

function fitHarmonicRegression(history, observedTicks) {
    const usablePoints = Math.min(observedTicks, history.length);
    if (usablePoints < MIN_REGRESSION_POINTS) {
        return null;
    }

    const values = history.slice(-usablePoints);
    const startTick = observedTicks - usablePoints + 1;
    const normalMatrix = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0]
    ];
    const normalVector = [0, 0, 0];

    for (let index = 0; index < usablePoints; index += 1) {
        const tick = startTick + index;
        const phase = tick / PREDICTOR_PERIOD_DIVISOR;
        const features = [1, Math.sin(phase), Math.cos(phase)];
        const target = values[index];

        for (let row = 0; row < features.length; row += 1) {
            normalVector[row] += features[row] * target;
            for (let column = 0; column < features.length; column += 1) {
                normalMatrix[row][column] += features[row] * features[column];
            }
        }
    }

    for (let diagonal = 0; diagonal < normalMatrix.length; diagonal += 1) {
        normalMatrix[diagonal][diagonal] += RIDGE_LAMBDA;
    }

    return solveLinearSystem(normalMatrix, normalVector);
}

async function updatePredictor(model, history, targetCpu) {
    if (!model || !Number.isFinite(targetCpu)) {
        return;
    }

    model.observedTicks = (model.observedTicks || 0) + 1;
}

async function predictLoad(model, history) {
    const paddedHistory = normalizeHistory(history);
    const fallback = paddedHistory.reduce((sum, value) => sum + value, 0) / paddedHistory.length;

    if (!model || FORCE_MOVING_AVERAGE_PREDICTOR) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    const coefficients = fitHarmonicRegression(paddedHistory, model.observedTicks || 0);
    if (!coefficients) {
        return clamp(Number(fallback.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
    }

    const nextTick = (model.observedTicks || 0) + 1;
    const phase = nextTick / PREDICTOR_PERIOD_DIVISOR;
    const [bias, sinWeight, cosWeight] = coefficients;
    const raw = bias + (sinWeight * Math.sin(phase)) + (cosWeight * Math.cos(phase));
    const blended = (raw * 0.75) + (fallback * 0.25);
    return clamp(Number(blended.toFixed(2)), PREDICTION_CLAMP_MIN, PREDICTION_CLAMP_MAX);
}

module.exports = {
    createLSTM,
    predictLoad,
    updatePredictor
};
