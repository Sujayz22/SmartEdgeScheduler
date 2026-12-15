# Panel Presentation: SmartEdgeScheduler

**Format:** 16 slides; this file is slide content, not a PowerPoint deck. Bullets are intended for the slides; the italic “Presenter cue” is a short speaking prompt.

## Slide 1 — Title and scope

**Self Adaptive Container Resource Scheduler for Kubernetes Edge Nodes**

**What this study evaluates:** a predictor–controller prototype in a reactive simulator.

**What it does not establish:** better Kubernetes node placement, production performance, physical battery savings, or formal safety.

Uma Maheswari G · Sujay Arun Panda · Shwet Gupta  
Vellore Institute of Technology

Corresponding author: Uma Maheswari G · g.umamaheshwari@vit.ac.in

*Presenter cue: “I’ll explain the simulator study and its evidence. A separate destination-selection prototype exists, but it is not part of these paper results.”*

## Slide 2 — Why study this problem?

- Edge applications run on devices with limited computing and energy resources.
- CPU load can rise and fall quickly; heat and battery state also matter.
- A controller may resize or evict workloads in response.
- Those actions change the system that the next prediction observes.
- So we should assess the prediction and the resulting actions together.

*Presenter cue: “A good forecast alone does not tell us whether the controller made a good decision.”*

## Slide 3 — What “scheduling” means here

- **Kubernetes scheduler:** chooses a node for a new, unscheduled Pod.
- **Descheduler/controller:** may evict a Pod that is already running.
- Evicting a Pod does not move its running state; its workload controller creates a replacement.
- Kubernetes then chooses where that replacement runs.
- In this paper, `MIGRATE` is a simulated action; the cluster smoke test used eviction, not live migration.

*Presenter cue: “Our paper evaluates a simulated control loop. It does not implement a scheduler that selects a destination node.”*

## Slide 4 — What previous work already covers

| Prior work | What it contributes |
|---|---|
| Kubernetes Scheduling Framework and Trimaran | Plugin extension points and load-aware placement scores |
| EdgeTimer (2024), EPRS (2026), KMPS (2026) | Learning-based scheduling for edge or edge–cloud settings |
| Kinitos (2025), CosmoSpan (2026) | Network-aware scheduling/rescheduling with physical testbed scenarios |
| K8sSim (2023) | Kubernetes scheduling simulation compared with real-cluster outcomes |
| ActTime (2026 preprint) | Separates forecasting quality from action and decision quality |

*Presenter cue: “These works mean we should not claim that reinforcement learning, edge scheduling, or Kubernetes rescheduling is new by itself.”*

## Slide 5 — The narrow research gap

- Prior work already studies edge scheduling, learning-based policies, simulator validation, and physical testbeds.
- Our **candidate empirical gap** is narrower: report prediction error alongside intervention behavior/cost, modeled battery/thermal indicators, and factual error after actions in one seeded reactive-control study.
- “Action-aware” describes how we evaluate errors after actions; the predictor itself does not take action history as input.
- This is a provisional positioning, not a definitive novelty claim.

*Presenter cue: “The contribution is a focused measurement study in our simulator, not a new general Kubernetes scheduler.”*

## Slide 6 — Objectives and research questions

**Objectives**

1. Compare the full LSTM/DQN-style controller package with a moving-average/heuristic baseline.
2. Measure prediction error, intervention cost, and modeled battery/thermal indicators.
3. Inspect prediction error after actions and test selected simulator assumptions.

**Research questions**

- Does the full package lower CPU forecast error in a fresh paired replication?
- What happens to intervention and modeled safety indicators?
- Does performance differ in normal and post-action periods?
- Do results persist against simpler controls and selected model changes?

*Presenter cue: “The main question is about this particular simulator and controller package, not real-cluster scheduling.”*

## Slide 7 — System overview

```text
Recent CPU readings ──> LSTM forecast ──┐
                                        ├─> DQN-style policy ─> action gate/cooldown
Battery + temperature state ────────────┘                           │
        ▲                                                            ▼
        └──────────── reactive simulator <── IGNORE / RESIZE / MIGRATE
```

- The controller sees CPU, predicted CPU, battery, and temperature.
- The simulator applies the action and produces the next state.
- The next forecast is therefore made after the previous action may have changed CPU.

*Presenter cue: “The feedback loop is why we report more than a forecast score.”*

## Slide 8 — Methodology: the MAPE-K loop

| Phase | What the prototype does |
|---|---|
| Monitor | Reads simulated CPU, predicted CPU, battery, and temperature |
| Analyze | Checks resize/migration thresholds and critical-state veto |
| Plan | Uses heuristic fallback during warm-up, then DQN-style action selection; applies a three-tick cooldown |
| Execute | Applies modeled effects in simulation; cluster smoke test separately exercised Pod eviction |
| Knowledge | Updates online predictor/policy state and retains recent history |

**Key gates:** resize at CPU ≥72% or predicted CPU ≥75%; migration at CPU ≥90% or predicted CPU ≥88%. The action mask rejects interventions if modeled battery is below 20% or temperature is above 75°C.

*Presenter cue: “The mask limits actions under selected modeled states. It does not keep the battery from draining or prove system safety.”*

## Slide 9 — What the simulator represents

- Three synthetic Pod CPU series with seeded variation and bursts.
- **Resize assumption:** CPU drops by 15 percentage points for about four ticks; battery cost is 2 points.
- **Migration assumption:** one-tick CPU spike, then a 25-point drop for about six ticks; battery cost is 5 points and temperature rises by 5°C.
- Battery drains with CPU load and may recharge slowly at low load; temperature rises under load and cools toward modeled ambient.
- These are hand-written assumptions, not measurements calibrated to an edge device.

*Presenter cue: “The results tell us what happens under this model. We cannot assume the same action effects on real hardware.”*

## Slide 10 — Experimental methodology

- **Primary replication:** 20 fresh seed-labelled pairs; 200 ticks per run; full package versus moving-average/heuristic baseline.
- Paired seeds share pre-generated exogenous CPU innovations; policy and predictor randomness use separate streams.
- Because actions change later CPU observations, realized system states can still differ between paired runs.
- Additional evidence: ten-seed post-hoc controls, a ten-seed predictor ablation, a five-seed migration-stress profile, and eight saved-trace sensitivity conditions.
- The seed set and protocol were selected during manuscript development, not prospectively preregistered.

*Presenter cue: “Pairing improves the comparison, but this was not a preregistered trial and feedback means the realized trajectories are not identical.”*

## Slide 11 — Measures and analysis

- **MAE:** average size of forecast errors; lower is better.
- **RMSE:** penalizes larger errors more; lower is better.
- **Intervention cost:** 1 unit per resize, 3 per migration.
- **Disruption cost:** 1 per resize, 5 per migration.
- **Post-action error:** error during the three ticks after an action; factual observations only, not a counterfactual comparison.
- Compare paired seed-level MAE; report a confidence interval and exact sign test.
- The repository “safety score” is a constructed summary, not a probability or guarantee of safety.

*Presenter cue: “All battery and temperature readings in the simulator are modeled values, not battery measurements from hardware.”*

## Slide 12 — Primary result: fresh 20-pair replication

| Metric | LSTM/DQN-style package | Moving-average/heuristic baseline |
|---|---:|---:|
| MAE, CPU percentage points | **7.0608** | 8.1894 |
| RMSE | **8.8565** | 10.1789 |
| Intervention cost/run | **5.2** | 17.0 |
| Disruption cost/run | **5.4** | 17.1 |
| Repository-defined safety score | 99.30 | 96.75 |

- MAE was lower in **20 of 20** paired runs.
- Mean MAE improvement: **1.1286 points** (95% paired interval: **0.8949–1.3624**); exact sign test **p = 0.000002**.
- Normal-load runs had no modeled battery-critical, depletion, or thermal-violation ticks; migrations were rare (2 vs. 1).

*Presenter cue: “This is evidence for the full package under the stated simulator protocol—not proof of performance on Kubernetes or a real edge device.”*

## Slide 13 — Other controls and important trade-offs

- On the shared ten-seed subset, MAE was lower for the full package than threshold control (**7.1514 vs. 8.1254**) and no-action (**7.1514 vs. 8.2917**).
- But both simpler controls scored **100** on the constructed safety score, versus **99.2** for the full package.
- No-action had the lowest intervention cost (**0.6** vs. **5.5** for the full package).
- Predictor-only ablation: full package MAE **7.2094**, predictor-only **7.6463**; full won 9/10 pairs. This still does not isolate every component.
- These controls are exploratory, post-hoc, and not multiplicity-adjusted.

*Presenter cue: “The MAE advantage does not mean the full controller wins on every operational objective.”*

## Slide 14 — Stress, sensitivity, and cluster smoke test

**Stress and sensitivity**

- In a five-seed migration-stress run, the full package made 46 simulated migrations vs. 18; mean disruption cost was 54.8 vs. 41.2.
- It recorded fewer battery-critical ticks (57 vs. 150), but both groups crossed the modeled 20% threshold.
- Across eight saved-trace sensitivity conditions, MAE favored the full package in every ten-pair row; results remain conditional on the simulator assumptions.

**Separate Kubernetes smoke test**

- Four Kind containers on one laptop; live Metrics API, one eviction, PDB rejection of excess evictions, and replica recovery.
- A Redis probe changed from 0.21 ms to 30.40 ms average under injected 30 ms `tc netem` delay.
- Battery/temperature remained modeled; the policy did not use network latency and did not select a destination node.

*Presenter cue: “The cluster run proves wiring for a small integration path, not policy benefit, energy savings, or physical edge behavior.”*

## Slide 15 — Analysis and discussion

- The strongest result is a repeatable **within-simulator** reduction in forecast error for the full package.
- The controller also used fewer intervention-cost units in the normal-load replication.
- Under stress, the full package traded more disruption cost and migrations for fewer battery-critical ticks.
- Post-action error describes what happened after actions; it does not tell us what would have happened without each action.
- The current study cannot say which component caused the result or whether the policy is better than published schedulers.

*Presenter cue: “The positive result and the stress trade-off should be shown together; neither should be hidden.”*

## Slide 16 — Why it is not submitted yet

**We are holding submission until the evidence matches the strength of the claims.**

1. Independent reproduction by another researcher/on another machine is still outstanding.
2. Simulator action effects need external calibration, or claims must remain explicitly within this model.
3. The related-work search is a rapid scoping search, not a systematic database review with independent screening.
4. There is no task-matched comparison with published schedulers and no multi-node placement evaluation in this paper.
5. The cluster run is one local integration smoke test—not a policy study, physical-edge experiment, or SLO/energy evaluation.
6. The title may suggest destination-node scheduling more strongly than the evaluated implementation supports; the wording and scope need author review.

**Next:** freeze protocol and claims; obtain independent reproduction; validate/calibrate the model; complete a screened literature review; then add task-matched baselines and real workload outcomes. A later destination-intent prototype is a separate track and is not evidence for this paper.

*Presenter cue: “Not submitting yet is a research-quality decision. The current results support a narrow simulator paper, but not a general scheduler or safety claim.”*

## References to show on the final slide or handout

- Kubernetes [Scheduling Framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) and [Descheduler](https://github.com/kubernetes-sigs/descheduler).
- Hao et al., [EdgeTimer](https://doi.org/10.1109/INFOCOM52122.2024.10621305), INFOCOM 2024.
- Tan et al., [EPRS](https://doi.org/10.3390/s26041168), *Sensors*, 2026.
- Huang et al., [KMPS](https://doi.org/10.1109/JIOT.2026.3658608), *IEEE IoT Journal*, 2026.
- Wen et al., [K8sSim](https://doi.org/10.3390/mi14030651), *Micromachines*, 2023.
- Tsokov and Kostadinov, [Kinitos](https://doi.org/10.1016/j.jnca.2025.104157), *Journal of Network and Computer Applications*, 2025.
- Bregar and Juric, [CosmoSpan](https://doi.org/10.1007/s10586-026-06669-7), *Cluster Computing*, 2026.
- Zhou et al., [ActTime](https://arxiv.org/abs/2610.25764), 2026 preprint.
