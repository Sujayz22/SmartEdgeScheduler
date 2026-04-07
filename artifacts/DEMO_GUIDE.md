# SmartEdgeScheduler — Demo Guide for Panelists

## Quick Start (30-Second Demo)

```bash
cd SmartEdgeScheduler
TICK_INTERVAL_MS=100 MAX_TICKS=120 RANDOM_SEED=42 node controller.js
```

Watch the scheduler make live decisions — each tick shows:

- **Battery draining** (100 → 80 → 60 → ...) based on CPU load
- **Temperature rising** (30°C → 40°C → ...) under sustained spikes
- **DQN actions** shifting from IGNORE → RESIZE → MIGRATE as conditions degrade
- **Protective Cordons** triggering when battery < 20% or temp > 75°C

> The reactive simulator (varying battery, temperature, action effects) is ON by default. To disable: `REACTIVE_SIMULATOR=false`.

---

## Recommended 5-Minute Demo Flow

### Step 1: Architecture Overview (1 min)

```text
Telemetry → LSTM Predictor → State [CPU, predicted, battery, temp] → DQN → Action → Edge Node
     ↑                                                                              |
     └──────────────────── Reactive Simulator ←─────────────────────────────────────┘
```

- **LSTM** (32 units, experience replay) forecasts next-tick CPU from 10-tick history
- **DQN** (2-layer, 24-unit) selects IGNORE / RESIZE / MIGRATE
- **Reactive Simulator** models battery drain, temperature dynamics, action effects on CPU
- **Protective Cordon** auto-triggers when battery < 20% or temp > 75°C

### Step 2: Run Main vs Baseline Comparison Live (2 min)

```bash
TICK_INTERVAL_MS=100 MAX_TICKS=120 RANDOM_SEED=42 COMPARISON_LABEL=live-demo node scripts/run-comparison.js
```

**What panelists will see:**

1. **Main run** (LSTM + DQN):

   - Predicted values track actual CPU closely
   - Battery drops, DQN responds with RESIZE/MIGRATE
   - Protective cordons fire near the end
   - Actions cause CPU fluctuations (realistic edge behavior)

2. **Baseline run** (moving average + passive):

   - Predictions lag behind spikes
   - Battery drains to 0% unchecked — **catastrophic node failure**
   - Temperature rises unchecked
   - Almost all actions are IGNORE

**After the run, show results:**

```bash
cat artifacts/comparisons/live-demo/comparison.md
```

### Step 3: Present Pre-Computed Paper Results (2 min)

Show the 5-seed aggregate tables:

```bash
cat artifacts/comparisons/lstm-final-static-500t/aggregate.md
cat artifacts/comparisons/lstm-final-reactive-500t/aggregate.md
```

**Key numbers:**

| Finding | Value |
| --- | --- |
| LSTM MAE improvement (static) | **1.79** (6.44 vs 8.22) |
| LSTM ablation improvement | **1.47** MAE (LSTM predictor only) |
| DQN intervention cost (120t demo) | **20** vs 0 baseline (highly optimized) |
| DQN intervention cost (500t) | **277.8** vs 3.4 baseline |
| Battery in baseline reactive runs | **Drains to 0%** (catastrophic) |
| Novel action–prediction trade-off | Reactive MAE worse *because* DQN acts to save hardware |

---

## npm Scripts Reference

| Command | Purpose |
| --- | --- |
| `npm start` | Run scheduler continuously |
| `npm run artifact:compare` | Main vs baseline comparison |
| `npm run artifact:ablate:predictor` | LSTM-only vs baseline ablation |
| `npm run artifact:compare:multiseed` | Multi-seed aggregate (5 seeds) |

### Key Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `TICK_INTERVAL_MS` | `5000` | Delay between ticks (`100` for demo, `10` for experiments) |
| `MAX_TICKS` | `0` (infinite) | Number of ticks |
| `RANDOM_SEED` | `1337` | Deterministic seed |
| `REACTIVE_SIMULATOR` | `true` | Battery/temp dynamics (disable with `false`) |

---

## Anticipated Panelist Q&A

**"Why not a real Kubernetes cluster?"**
The seeded simulator enables reproducible multi-seed experiments. The code supports live clusters via Prometheus (`USE_PROMETHEUS=true`), falling back to simulation when no cluster is available.

**"Why does prediction get worse in reactive mode?"**
Novel finding: the DQN's RESIZE/MIGRATE actions change future CPU, creating noise the LSTM hasn't trained on. The baseline gets better prediction *because it does nothing* — but that means 0% battery and unchecked temperatures. Prediction accuracy alone is insufficient as an evaluation metric.

**"What is the intervention cost?"**
`RESIZE × 1 + MIGRATE × 3`. MIGRATE is penalized 3x for network overhead (image pulls, state transfer). This metric is absent from most RL scheduling papers and provides an interpretable measure of policy aggressiveness.

**"Doesn't Zhou et al. already use a DQN for Kubernetes scheduling?"**
Yes, but Zhou et al. solves the *initial placement* problem using current state metrics (like standard datacenters). Our system is a *continuous descheduler* focused on severe edge physics. We feed *LSTM-predicted futures* into the DQN (not just current states) and explicitly optimize for battery/thermal survivability. We also uncovered the **Action-Prediction Trade-off** that initial-placement papers inherently miss.

### Limitations

1. Simplified single-node simulator (real edges have multi-node topologies)
2. LSTM trains from scratch each run (no transfer learning)
3. Manually tuned DQN reward coefficients

---

## Files to Show

| File | What it demonstrates |
| --- | --- |
| `lstm.js` | Real LSTM with experience replay buffer |
| `dqn.js` | DQN agent with action-cost reward shaping |
| `metrics.js` | Reactive simulator (battery, temp, action effects) |
| `controller.js` | Main scheduling control loop |
| `artifacts/RESEARCH_SUMMARY.md` | All findings with tables |
| `artifacts/EVALUATION_VS_LITERATURE.md` | STaSA, REACH, PAX comparison |
