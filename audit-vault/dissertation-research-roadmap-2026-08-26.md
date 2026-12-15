# Dissertation Research Roadmap - 2026-08-26

## Working Thesis

Do not position this as "LSTM + DQN beats a moving average scheduler." The current artifact cannot defend that cleanly.

A publishable dissertation direction is:

> Safety-constrained, action-aware edge descheduling for Kubernetes-class clusters, evaluated under battery, thermal, and intervention-cost constraints.

This is stronger because it makes the hard part explicit: once actions change the environment, forecasting accuracy alone is no longer enough. The scheduler must optimize a multi-objective survival/control problem.

## Literature Position

Current edge RL scheduling literature is crowded around task offloading, caching, and resource allocation. A 2025 Cluster Computing survey classifies MEC DRL scheduling work across caching, computation offloading, and resource management, and emphasizes execution time, energy, QoS, and resource management as recurring objectives.

Kubernetes has native extension points and adjacent controllers:

- Scheduling Framework plugins are the Kubernetes-native way to influence scheduling.
- Scheduler Plugins already include real-load-aware work such as Trimaran.
- Descheduler is the closest operational analogue for moving already-running pods. It evicts pods according to policy and relies on the default scheduler to place replacements.

Therefore, this project should not claim to replace Kubernetes scheduling. It should claim to extend the evaluation/control surface for edge environments where battery and thermal state are first-class constraints.

Useful sources:

- Kubernetes Scheduling Framework: https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/
- Kubernetes Scheduling Framework KEP: https://www.kubernetes.dev/resources/keps/624/
- Kubernetes SIG Descheduler: https://github.com/kubernetes-sigs/descheduler
- Scheduler Plugins docs: https://scheduler-plugins.sigs.k8s.io/docs/
- MEC DRL scheduling survey: https://link.springer.com/article/10.1007/s10586-024-04893-7

## Simulation Evidence From This Turn

### Static 200-Tick Main vs Baseline

Command family:

- `SEEDS=7,21,42,84,1337`
- `MAX_TICKS=200`
- `TICK_INTERVAL_MS=1`
- `COMPARISON_LABEL=research-static-200t`
- `LEFT_VARIANT=main`
- `RIGHT_VARIANT=baseline`
- `REACTIVE_SIMULATOR=false`

Summary:

- Main MAE: `6.8429`
- Baseline MAE: `8.5212`
- MAE delta: `-1.6783`
- Main RMSE: `8.5717`
- Baseline RMSE: `10.3471`
- RMSE delta: `-1.7754`
- MAE wins: `5/5`
- RMSE wins: `5/5`
- Main intervention cost: `49`
- Baseline intervention cost: `22.6`

Interpretation:

Static mode supports a forecasting claim, but not a scheduling claim. In static mode, actions do not affect CPU, battery, or temperature, so the controller's extra interventions are not causally rewarded.

### Predictor-Only 200-Tick Ablation

Command family:

- `RANDOM_SEED=42`
- `MAX_TICKS=200`
- `COMPARISON_LABEL=research-ablation-200t`

Summary:

- Predictor-only MAE: `6.4217`
- Baseline MAE: `7.852`
- MAE delta: `-1.4303`
- Predictor-only RMSE: `8.1249`
- Baseline RMSE: `9.6643`
- RMSE delta: `-1.5394`
- Intervention cost delta: `1`

Interpretation:

This is the cleanest positive result. It isolates the LSTM-style predictor from the DQN path.

### Reactive 200-Tick Main vs Baseline

Command family:

- `SEEDS=7,21,42,84,1337`
- `MAX_TICKS=200`
- `TICK_INTERVAL_MS=1`
- `COMPARISON_LABEL=research-reactive-200t`
- `REACTIVE_SIMULATOR=true`

Aggregate summary:

- Main MAE: `11.383`
- Baseline MAE: `8.3234`
- MAE delta: `3.0596`
- Main RMSE: `14.0216`
- Baseline RMSE: `10.3448`
- RMSE delta: `3.6768`
- MAE wins: `0/5`
- RMSE wins: `0/5`
- Main intervention cost: `89.6`
- Baseline intervention cost: `16.8`

Survival diagnostics extracted from metrics CSVs:

| Seed | Main first battery <20 | Main first battery 0 | Main min battery | Baseline min battery | Main false migrations |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 101 | 111 | 0 | 43.7 | 10 |
| 21 | 79 | 90 | 0 | 41.9 | 8 |
| 42 | 191 | none | 1.6 | 49.9 | 8 |
| 84 | 109 | 116 | 0 | 46.3 | 10 |
| 1337 | 187 | 200 | 0 | 47.4 | 6 |

Interpretation:

The current learned controller is not a survivability win. It drains battery to zero in 4/5 seeds by 200 ticks, while the heuristic baseline never drops below 41.9%. This likely comes from unsafe exploration and expensive MIGRATE actions. The dissertation opportunity is to fix this with constraints, not to hide it.

## What Would Make This Publishing Worthy

### 1. Reframe the contribution around safety-constrained control

Bad claim:

- "DQN improves Kubernetes scheduling."

Defensible claim:

- "A safety-constrained action-aware controller reduces edge-node risk under thermal and battery constraints while bounding intervention cost."

Needed metrics:

- first battery-critical tick
- battery area under threshold
- thermal violation count
- SLA/load violation count
- intervention cost
- pod disruption count
- prediction MAE/RMSE split by pre-action and post-action regimes

### 2. Make forecasting action-aware

Current predictor learns from a stream where interventions may change future CPU but the model is not told which actions happened. In reactive mode this makes predictions worse after control events.

Upgrade:

- Include previous action, action age, and active effect counters as predictor inputs.
- Compare univariate LSTM vs action-aware LSTM/GRU/TCN vs moving average vs EWMA.
- Report prediction error separately for normal periods and post-intervention periods.

### 3. Replace unconstrained DQN with constrained policy learning

Current DQN path is unstable and unsafe.

Upgrade options:

- Constrained DQN with action masks.
- Double DQN with replay buffer and target network.
- Conservative baseline policy plus learned residual adjustment.
- Model predictive control baseline.
- Rule-based safety shield that overrides any action likely to violate battery/disruption budgets.

Minimum viable dissertation fix:

- Gate exploration through the same action safety mask as exploitation.
- Normalize states.
- Penalize battery depletion much earlier, not only after critical failure.
- Track and cap disruption budget per time window.

### 4. Add serious baselines

Current baseline is mostly moving average plus heuristic policy. Reviewers will want more.

Baselines:

- Kubernetes default: no custom action.
- Heuristic threshold controller.
- EWMA predictor plus heuristic controller.
- HPA-like CPU threshold policy.
- VPA-like resize recommender policy.
- Descheduler-like low/high utilization policy.
- Oracle predictor upper bound.
- No-action survival baseline.

### 5. Build a reproducibility and testing harness

Required:

- `npm test`
- seeded replay sampling
- same-seed repeatability check
- JSON metric schema
- run manifest records TensorFlow backend, Node version, Git commit, dirty status, env vars
- automated table generation from raw CSVs

This matters because the repo currently promises reproducibility but the main neural path diverges under repeated same-seed runs.

### 6. Move toward Kubernetes-native architecture

Dissertation architecture should map clearly to Kubernetes:

- Predictor/controller as an operator or controller loop.
- Descheduling decisions using the eviction subresource.
- Explicit allowlists, namespace selectors, PDB awareness, and max evictions per node/namespace.
- Optional scheduler plugin integration for initial placement.
- Metrics from Prometheus/metrics-server plus edge telemetry from node exporter or a device agent.

### 7. Add external or semi-real traces

Simulator-only is acceptable for a dissertation prototype, but publishing improves if it includes trace realism.

Options:

- NASA/Google/Borg-style cluster traces if accessible.
- Synthetic traces calibrated against real edge workload profiles.
- Local k3d/kind experiment with stress-ng workloads and measured CPU.
- Raspberry Pi or laptop edge-node thermal/battery proxy experiment, even small scale.

## Proposed Dissertation Chapter Spine

1. Problem: edge Kubernetes workloads face resource, battery, and thermal constraints that cloud schedulers do not model directly.
2. Literature: MEC DRL scheduling, Kubernetes scheduling/descheduling, predictive autoscaling.
3. System: telemetry ingestion, action-aware forecasting, safety-shielded policy, Kubernetes action layer.
4. Simulator: stochastic workload generator plus reactive battery/thermal/action dynamics.
5. Evaluation: baselines, metrics, reproducibility, ablations.
6. Results: predictor helps in static traces; unconstrained learned control fails; safety-constrained/action-aware control improves survival-cost trade-off.
7. Discussion: action-prediction feedback loop, sim-to-real limits, Kubernetes integration constraints.

## Immediate Build Plan

1. Add metrics that expose failure honestly: battery-critical ticks, thermal violations, SLA/load violations, disruption count, false intervention count.
2. Fix action masking for DQN exploration.
3. Add action-aware predictor features.
4. Add `heuristic`, `no_action`, `hpa_like`, and `oracle_predictor` profiles.
5. Add a simulation report script that produces dissertation tables directly.
6. Rewrite paper-facing claims around the new evidence.
7. Only then tune the learned controller.

## Bottom Line

The current repo is not dissertation-publishing worthy as claimed. It can become worthy if the dissertation owns the core discovery: closed-loop edge scheduling changes the data-generating process, so prediction accuracy and control success conflict unless the model is action-aware and safety-constrained.
