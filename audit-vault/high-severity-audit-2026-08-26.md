# High-Severity Audit - 2026-08-26

## Scope

Reviewed the full runtime and artifact path:

- `controller.js`
- `metrics.js`
- `lstm.js`
- `dqn.js`
- `actions.js`
- `logger.js`
- `rng.js`
- `kube-config.js`
- `scripts/run-artifact.js`
- `scripts/run-comparison.js`
- `scripts/run-multi-seed-report.js`
- `scripts/run-paper-bundle.js`
- `scripts/metrics-summary.js`
- `plot.py`
- paper-facing docs under `README.md` and `artifacts/`

## P1 Findings

### 1. Fixed-seed runs are not reproducible in the default learning path

Evidence:

- `README.md:11` says the simulator-based protocol is fully reproducible under fixed seeds.
- `README.md:28` says the simulator and epsilon-greedy policy use `RANDOM_SEED`.
- `lstm.js:69` samples replay batches with `Math.random()`, bypassing `rng.js`.
- TensorFlow model initialization/training is not seeded in `lstm.js` or `dqn.js`.
- Two audit runs with `RANDOM_SEED=123`, `MAX_TICKS=16`, and `TICK_INTERVAL_MS=1` produced identical CPU inputs but different predictions and actions:
  - tick 6: `predicted=44.82` vs `36.15`
  - tick 7: `MIGRATE` vs `RESIZE`
  - final summaries: action counts `IGNORE=11, RESIZE=2, MIGRATE=3` vs `IGNORE=11, RESIZE=3, MIGRATE=2`

Impact:

The paper-facing reproducibility claim is false for the default `main` variant. Multi-seed aggregates are also not exactly replayable unless learning randomness is controlled or the claim is narrowed.

Likely fix:

Route replay sampling through `rng.js`, seed TensorFlow initialization where possible, or explicitly mark neural-training runs as statistically repeatable rather than bitwise reproducible. Add a reproducibility check that runs the same seed twice and compares non-timestamp metrics.

### 2. DQN exploration bypasses action safety gating and cooldown

Evidence:

- Normal model actions are passed through `normalizeChosenAction()` and cooldown logic at `dqn.js:151-158`.
- Fallback actions are also gated at `dqn.js:126-136`.
- Random exploration returns immediately at `dqn.js:141-142`, before safety gating or cooldown.
- In the 12-tick smoke run, the controller migrated at tick 7 with actual CPU `53.09` and predicted `90.1`; in the 16-tick repeat, one run migrated at tick 14 with actual CPU `50.64` and predicted `61.16`.

Impact:

The controller can perform expensive or disruptive interventions during low-load/non-critical states simply because epsilon exploration picked them. This undermines both safety and the interpretation of intervention-cost metrics.

Likely fix:

Normalize and cooldown random actions exactly like model-selected actions. If exploration must include unsafe actions for research, keep it disabled in paper-facing and Kubernetes-facing profiles.

### 3. Current static evaluation does not measure scheduling benefit

Evidence:

- In `metrics.js:51-53`, `applyActionEffect()` returns immediately unless `REACTIVE_SIMULATOR=true`.
- The headline static protocol uses `REACTIVE_SIMULATOR=false` in `scripts/run-paper-bundle.js:155`.
- `scripts/metrics-summary.js:88-100` scores prediction error, battery/temp summaries, action counts, and a hand-coded intervention cost, but static-mode actions cannot affect CPU, battery, or temperature.

Impact:

Static mode can evaluate forecasting error, but not scheduling quality. Any claim that the full controller improves edge scheduling under the static simulator is overclaimed; actions are causally disconnected from outcomes.

Likely fix:

Frame static results as predictor-only evidence, and make scheduling claims depend on reactive or cluster-backed metrics. Add outcome metrics that actions can actually influence.

### 4. Paper-facing claims contradict the refreshed artifact bundle

Evidence:

- `README.md:268` says the full controller outperforms the moving-average baseline on forecasting error across multiple seeds.
- `artifacts/SUBMISSION_BUNDLE.md:5` says the refreshed protocol shows predictor-only improves, but the full controller does not outperform baseline once policy actions are enabled.
- `artifacts/SUBMISSION_BUNDLE.md:21-25` reports static multi-seed MAE/RMSE and intervention cost worse for the full controller.

Impact:

The repository currently tells two incompatible stories. A reader following `README.md` can cite a claim that the repo's own final bundle rejects.

Likely fix:

Make `README.md`, `artifacts/RESEARCH_SUMMARY.md`, and `artifacts/EVALUATION_VS_LITERATURE.md` follow `SUBMISSION_BUNDLE.md` unless a new validated run reverses it.

## P2 Findings

### 5. DQN training is not a stable DQN implementation

Evidence:

- `createDQN()` accepts raw state features in the approximate range `0-100` at `dqn.js:101-113`.
- Predictions/train targets also use raw states at `dqn.js:244-256`.
- Training is one transition at a time with `model.fit()` at `dqn.js:260`; there is no replay buffer, target network, terminal handling, or state scaling.

Impact:

This is closer to online Q-function fitting than a robust DQN. It can be acceptable as a toy controller, but paper wording should avoid implying a mature deep-RL training setup.

Likely fix:

Normalize state inputs, add replay and a target network, or downgrade language to "DQN-style policy model".

### 6. Cluster actions are broader than the scheduler decision model

Evidence:

- `controller.js:30-43` lists all pods in all namespaces when Kubernetes is available.
- `controller.js:53-66` applies `RESIZE`/`MIGRATE` to every listed pod.
- `actions.js:49-51` only simulates resize; eviction calls the Kubernetes eviction API at `actions.js:34-47`.

Impact:

In a live cluster, a single high average CPU signal can evict many unrelated pods. That is dangerous and not aligned with a targeted scheduler.

Likely fix:

Require a namespace/label selector allowlist before live actions. Keep live eviction disabled by default in artifact runs.

### 7. There is no automated test harness

Evidence:

- `npm test` fails with `Missing script: "test"`.
- Existing confidence comes from artifact scripts and generated summaries.

Impact:

Regressions in seeded behavior, CSV parsing, action gating, and reward logic are easy to miss.

Likely fix:

Add focused unit tests for `rng.js`, `dqn.js`, `metrics.js`, `scripts/metrics-summary.js`, plus a smoke artifact test with a tiny tick count.

## Verification Run Notes

- Smoke command: `node -e "process.env.RANDOM_SEED='42'; process.env.MAX_TICKS='12'; process.env.TICK_INTERVAL_MS='1'; process.env.RUN_LABEL='audit-smoke-42'; require('./scripts/run-artifact.js')"`
- Repeat A/B commands used `RANDOM_SEED=123`, `MAX_TICKS=16`, `TICK_INTERVAL_MS=1`, labels `audit-repeat-a` and `audit-repeat-b`.
- `npm test` failed because no test script exists.

Generated outputs:

- `artifacts/runs/audit-smoke-42/`
- `artifacts/runs/audit-repeat-a/`
- `artifacts/runs/audit-repeat-b/`

## Next Patch Order

1. Fix DQN exploration gating and cooldown.
2. Add deterministic replay sampling and a reproducibility smoke test.
3. Normalize DQN state inputs or disable learned DQN in headline protocol.
4. Reconcile paper-facing claims with `artifacts/SUBMISSION_BUNDLE.md`.
5. Add live-cluster action allowlists before any real eviction/cordon behavior is considered safe.
