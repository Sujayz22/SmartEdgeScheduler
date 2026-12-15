# Presenter Study Guide: SmartEdgeScheduler

This guide is for understanding and defending the **previous simulator-study paper**. It is not the destination-placement follow-up. Read this alongside [PANEL_PRESENTATION_CONTENT.md](PANEL_PRESENTATION_CONTENT.md), the current [IEEE manuscript](IEEE_PAPER.tex), [research summary](RESEARCH_SUMMARY.md), [publication-readiness record](PUBLICATION_READINESS.md), and [literature review](LITERATURE_REVIEW.md).

## 1. The paper in one sentence

The paper compares a compact LSTM/DQN-style controller with simpler controls in a hand-written reactive simulator, measuring CPU forecast errors together with simulated intervention and battery/temperature outcomes.

The defensible conclusion is:

> In the specified simulator protocol, the full controller package had lower CPU forecast error than the moving-average/heuristic baseline in a fresh 20-pair run, but results remain model-dependent and do not establish better Kubernetes scheduling, real-device safety, energy savings, or latency improvement.

If you remember only one thing, remember the boundary: **this paper evaluates a predictive-control loop in simulation; it does not evaluate a destination-selecting Kubernetes scheduler.**

## 2. What the system is

### Kubernetes basics

- A **container** runs an application process.
- A **Pod** is the Kubernetes unit that contains one or more containers.
- A **node** is a machine or virtual machine that runs Pods.
- The Kubernetes **scheduler** picks a node for a new Pod that has not yet been assigned to one.
- A **descheduler/controller** may evict a running Pod. Its Deployment or other owner then creates a replacement, and the scheduler makes a new placement decision.
- **Eviction is not live migration.** It does not copy a running process and its memory state to another node.
- A **PodDisruptionBudget (PDB)** limits voluntary disruption so an application can retain a required number of available replicas.

### SmartEdgeScheduler in the paper

Think of it as a feedback controller that observes CPU load and simulated device state, estimates near-future CPU, then chooses one of three interventions:

1. `IGNORE`
2. `RESIZE`
3. `MIGRATE`

The paper's simulator implements the effects of these actions using formulas. Its Kubernetes integration can request Pod eviction when enabled, but the paper implementation does not choose a target node. Kubernetes chooses where a replacement runs.

### LSTM and DQN-style policy

- **LSTM:** a neural network suited to sequences. It receives a recent window of CPU utilization and predicts a near-future value. The prototype uses a ten-sample history, a 32-unit LSTM layer, and a moving-average fallback while observations accumulate.
- **DQN-style controller:** a small neural network estimates which action is most useful for a state. The state includes current CPU, predicted CPU, battery, and temperature. The implementation warms up with a heuristic, then uses epsilon-greedy action selection and online Q-value updates.
- “DQN-style” is a careful term. Do not imply the code implements every stabilizing feature found in a full production DQN system.
- The policy also has fixed action thresholds and a three-tick cooldown. It does not dynamically pick a destination node.

### MAPE-K, in plain language

| Letter | Meaning | In this project |
|---|---|---|
| Monitor | Observe the system | CPU, forecast, modeled battery, modeled temperature |
| Analyze | Decide whether intervention is warranted | Fixed CPU/forecast thresholds and critical-state check |
| Plan | Choose an action | Heuristic during warm-up, then DQN-style action choice; cooldown applies |
| Execute | Apply the action | Simulated resize/migration effects; separately, a cluster smoke test exercised eviction |
| Knowledge | Retain/update what the controller uses | Recent CPU history, online predictor/policy state, exploration state |

The thresholds are fixed. “Self-adaptive” here refers to the online prediction/control loop and state updates; it does **not** mean that all thresholds, scoring weights, or node destinations are learned automatically.

## 3. What the simulator assumes

The model creates three synthetic CPU utilization streams using seeded variation, gradual oscillation, and occasional spikes. It then applies chosen action effects:

- A resize subtracts about 15 CPU percentage points for about four ticks and costs two battery points.
- A migration briefly adds a CPU spike, then subtracts about 25 CPU points for about six ticks; it costs five battery points and adds five degrees of modeled temperature.
- CPU load drains modeled battery. Low load can allow a small modeled recharge. High load adds modeled heat, which cools toward a modeled ambient temperature.

These values are **assumptions in code**, not measurements from a physical edge device. A change in those assumptions can change the results. The sensitivity study changes selected effects, costs, and battery drain, but it does not calibrate the simulator or cover every model assumption.

### The battery question

Battery starts at 100% in the simulator and is supposed to change as simulated workload and actions evolve. In some low-load periods the reactive model allows a small recharge. The reported battery is **not** a laptop or edge-device battery measurement. The normal-load 20-pair replication had no battery-critical or depletion ticks; the separate stress run crossed the modeled critical threshold for both policies. That is not evidence that real hardware would behave the same way.

The local Kind telemetry smoke checks also used modeled battery/temperature values while reading CPU from Kubernetes Metrics Server. In those checks, the modeled battery decreased slightly; the checks verified telemetry wiring, not the controller's battery-policy benefit.

## 4. How to explain the experiments

### Main replication

- Two configurations were run: full LSTM/DQN-style package and moving-average/heuristic baseline.
- There were 20 seed-labelled pairs, each with 200 simulator ticks.
- Both policies received matched pre-action CPU innovations for each seed, using separated random streams.
- Since each policy can take different actions, later observed CPU states can still diverge. Pairing controls the exogenous inputs; it does not force identical post-action paths.
- Each seed-level run is one unit in the paired analysis.
- The seed set and protocol were chosen while preparing the manuscript, not registered before the work began.

### Additional experiments

- Ten-seed, post-hoc comparisons against threshold-based control and no-action.
- Ten-seed predictor-only ablation. This helps compare packages but does not isolate every component or the action mask.
- Five-seed migration-stress profile, reported separately because it uses a different load pattern and is exploratory.
- Eight saved-trace sensitivity conditions: normal/stress profiles crossed with base, weaker action effects, higher modeled action costs, or higher battery drain.
- One seven-hour CODEF worker trace with 5,040 samples was characterized descriptively. It is **not** used to train the controller or evaluate the policy because node/core metadata needed for that purpose was unavailable.

## 5. Understand the headline numbers

### Main 20-pair comparison

| Measure | Full package | Moving-average/heuristic | How to interpret |
|---|---:|---:|---|
| MAE | 7.0608 | 8.1894 | Lower average forecast error for the full package |
| RMSE | 8.8565 | 10.1789 | Lower error with extra penalty for large misses |
| Intervention cost per run | 5.2 | 17.0 | Lower under the study's assigned cost units |
| Disruption cost per run | 5.4 | 17.1 | Lower under the assigned disruption units |
| Constructed safety score | 99.30 | 96.75 | Higher, but this score is not a safety probability |
| False interventions per run | 1.4 | 6.5 | Fewer by the repository's definition |
| Resize / simulated migrate actions | 98 / 2 | 337 / 1 | Migration-specific conclusions are weak because events are rare |

MAE difference: **1.1286 CPU percentage points** lower for the full package, about **13.8% relative** to the baseline MAE. A percentage point is the difference between, for example, 8% and 7%; it is not a 1.1286% relative change.

All 20 paired seed differences favored the full package. The manuscript reports a paired 95% confidence interval of 0.8949–1.3624 points and a two-sided exact sign-test value of 0.000002. The p-value is the probability of an outcome at least this imbalanced under the sign test's null assumptions; it is not the probability the paper is wrong, and it does not show that the simulator represents real edge hardware.

### Why the extra controls matter

On ten post-hoc shared seeds, the full package had lower MAE than both threshold-based control and no-action. But:

- The simpler controls scored 100 on the constructed safety score; the full package scored 99.2.
- No-action used the least intervention cost (0.6 vs. 5.5 for the full package).
- The controls were selected after the main research process, use only ten pairs, and were not corrected for multiple comparisons.

This means forecasting accuracy is only one objective. Do not say the full package is unconditionally “better.”

### Why the stress result matters

In five exploratory migration-stress runs, the full package had lower MAE, but it generated 46 simulated migrations vs. 18 and had higher mean disruption cost (54.8 vs. 41.2). It had 57 battery-critical ticks vs. 150 for baseline, but both policies crossed the modeled battery threshold. The sample is small and the result depends on the hand-written stress profile. Present it as a trade-off and counterexample to a one-number success story.

### Post-action error

The paper looks at the three ticks after a controller action. In the 20-pair replication, post-action MAE was 8.8229 for the full package and 8.9740 for baseline, over 300 and 1,014 pooled observations respectively. These are realized observations after different action sequences. They are not a controlled “action versus no action from the same state” experiment, so they cannot show the causal effect of migration or resize.

## 6. What previous work means for our gap

| Work/system | What the panel may expect you to know | How to position our study |
|---|---|---|
| Kubernetes Scheduler Framework / Trimaran | Kubernetes has scheduler extension points; load-aware scoring already exists | We do not introduce Kubernetes load-aware scheduling |
| EdgeTimer (2024) | Deep RL for edge scheduling, adaptive timescales, production-trace evaluation | Related learning-based scheduling, but a different objective/system |
| EPRS (2026) | Learning-based scheduler evaluated on Kubernetes edge hardware | Evidence that a physical edge evaluation is possible and expected |
| KMPS (2026) | Learning-based Kubernetes edge-cloud scheduling | Broad RL/Kubernetes novelty claims are not defensible |
| Kinitos (2025) | Network-aware scheduling/descheduling with an ARM64 testbed | Direct precedent for real edge rescheduling and network outcomes |
| CosmoSpan (2026) | Adaptive edge-cloud scheduling/rescheduling with simulation and a physical multi-cluster scenario | Strong validation precedent; our simulator is not validated by their results |
| K8sSim (2023) | Simulator comparison against real-cluster scheduling outcomes | A reminder that our own simulator needs validation |
| ActTime (2026 preprint) | Distinguishes forecast accuracy from intervention fidelity and decision value | Our post-action metric is descriptive; the predictor is not action-conditioned |

Our gap is not “nobody has done this.” The candidate contribution is a modest within-model report that puts forecast error, action costs/frequency, modeled battery/thermal outcomes, and factual post-action errors side by side for this controller package. A systematic search could change or narrow that statement.

## 7. The cluster smoke test: what it proves and what it does not

The paper's separate four-node Kind smoke test used one control plane and three worker containers on one laptop. It demonstrated that the controller could read CPU metrics, one Pod eviction could be accepted, excess voluntary evictions could be rejected by a PDB, and a Deployment could restore its replica count. Separately, Redis latency changed from 0.21 ms to 30.40 ms average while a 30 ms `tc netem` delay was applied.

It does **not** demonstrate that:

- the controller used latency to make a decision (it did not);
- SmartEdge chose a target node (Kubernetes did);
- the full policy beats the Kubernetes default scheduler;
- service-level latency improved under the policy;
- a physical edge device's battery or temperature was measured;
- the simulator's action response matches real hardware.

A separate destination-intent prototype was built later. It is not part of this paper's methods or results and should not be presented as evidence for the manuscript.

## 8. Why the paper has not been submitted

You can say this without sounding apologetic:

> “The result is promising within our simulator, but we have not submitted because the current evidence does not yet support a broad real-world scheduler claim. We still need independent reproduction, stronger validation of simulator assumptions, task-matched baselines, and a more complete literature review. We are presenting the result with that scope stated clearly rather than claiming more than we measured.”

The specific research reasons are:

1. **External validity:** action effects and battery/temperature are hand-modeled; the Kind run is only an integration check.
2. **No placement comparison:** the paper does not choose destination nodes or compare placement quality with kube-scheduler.
3. **Limited baseline coverage:** selected controls exist, but no task-matched comparison against published methods such as Kinitos, Trimaran, or EPRS.
4. **No independent reproduction:** scripts, traces, hashes, and a replay exist, but another researcher has not reproduced the study on another machine.
5. **Literature review is rapid, not systematic:** a database-exported, deduplicated, independently screened search remains necessary for a definitive novelty claim.
6. **Exploratory analyses:** controls were post-hoc; stress has five seeds; protocol was not prospectively preregistered; normal-load migration count is only two vs. one.
7. **Claim/title alignment:** the title can lead readers to expect a Kubernetes scheduler that chooses nodes. The paper must clearly state its tested scope, and the authors should consider whether the title is too broad.

Submission also requires routine author/venue sign-off: confirm author details and ordering, target-venue formatting and page limits, and that the AI-use disclosure matches the venue's current rules and actual contribution. These are not substitutes for the scientific gaps above.

## 9. Questions panel members may ask

### “Does this prove your scheduler is better than Kubernetes' default scheduler?”

**Answer:** “No. The main comparison is between two controller packages in a simulator. The Kind test checked basic metrics/eviction/PDB wiring, but it did not compare scheduler policies or destination quality.”

### “Why do you call it a scheduler if it does not select a node?”

**Answer:** “That is a fair scope concern. The evaluated implementation chooses an intervention such as eviction, but the Kubernetes scheduler chooses the replacement node. We need to make that distinction explicit and review whether the title matches the contribution. A separate destination-selection prototype is follow-up work, not part of these results.”

### “What is new here?”

**Answer:** “We are not claiming a new general scheduling algorithm. The candidate contribution is a within-simulator evaluation that reports forecast accuracy together with intervention behavior and modeled battery/thermal indicators, including error after actions. The novelty position is provisional until a systematic literature review is completed.”

### “What makes the controller self-adaptive?”

**Answer:** “It updates an LSTM predictor online and uses a DQN-style policy after a heuristic warm-up. It reacts to measured/simulated state and has an action cooldown. Its thresholds are fixed, and it does not select a node. The name should not be taken to mean that it learns every control parameter or guarantees adaptation to a new cluster.”

### “Are the battery and temperature values real?”

**Answer:** “No. They are simulated states from hand-written equations. The Kind test used real CPU Metrics API readings but kept battery and temperature modeled. We therefore make no measured energy or physical battery claim.”

### “If no battery-critical event happened in the main run, why is battery included?”

**Answer:** “It is a modeled state in the controller and a reported outcome. The normal-load 20-pair runs had no threshold crossings, while the separate stress experiment did. That contrast motivates further testing, but it does not validate battery behavior on hardware.”

### “Why is the baseline not ‘no action’?”

**Answer:** “The primary comparator is the existing moving-average/heuristic policy, so it is a direct package comparison. We added post-hoc threshold and no-action controls on ten shared seeds. They help, but are exploratory and not a complete baseline suite.”

### “Does p = 0.000002 mean the method is proven?”

**Answer:** “No. It indicates that all 20 paired seed differences favored the full package under the sign-test null assumptions. It says nothing about whether the simulator is realistic or the result generalizes outside it.”

### “Could the full controller just be doing less?”

**Answer:** “In the normal replication it used fewer intervention-cost units than the heuristic baseline. But on the ten-seed controls, no-action had even lower cost and a slightly higher constructed safety score. We report that trade-off; we do not claim one policy wins every measure.”

### “Why do actions make forecasting difficult?”

**Answer:** “An action changes subsequent CPU. The predictor is then forecasting a system that has been changed by the controller. Our post-action analysis describes factual errors after those events; it does not estimate the counterfactual result without an action.”

### “Why use CODEF data?”

**Answer:** “We used one worker trace to describe the range and variability of CPU and memory signals. It lacks enough topology and capacity metadata for placement evaluation, so it was not used to train or test the policy.”

### “Why not publish now?”

**Answer:** “Because the evidence is promising but bounded to one hand-written simulator. Independent reproduction, model validation, task-matched baselines, and a database-backed review are still needed before making a broader or definitive claim.”

## 10. Phrases to use and phrases to avoid

| Prefer | Avoid |
|---|---|
| “In this simulator protocol…” | “Our scheduler is better than Kubernetes.” |
| “LSTM/DQN-style controller package” | “A proven safe RL scheduler” |
| “Modeled battery/temperature” | “Battery life improved” |
| “Pod eviction followed by replacement” | “Live migration” |
| “Factual post-action error” | “We measured the causal effect of actions” |
| “One local Kind integration smoke test” | “Validated on a real edge cluster” |
| “Candidate empirical gap; review is non-systematic” | “First-ever” / “no prior work” |

## 11. Suggested talk flow

For a 10–12 minute panel presentation:

1. Spend 1 minute on the problem and the exact paper scope.
2. Spend 2 minutes on prior work, gap, objectives, and loop architecture.
3. Spend 2 minutes on the simulator, baseline, and experimental protocol.
4. Spend 3 minutes on main results, controls, and stress trade-offs.
5. Spend 2 minutes on limitations, why the paper is not submitted, and the next work.
6. Keep detailed seed lists, equations, and run artifacts for questions rather than reading them aloud.

## 12. Final preparation checklist

- Practice saying the scope sentence: “This is a simulator-based control study, not a destination-selection scheduler evaluation.”
- Memorize the key pair: MAE 7.0608 vs. 8.1894; 20/20 paired wins; improvement 1.1286 CPU percentage points.
- Also memorize the counterevidence: stress disruption cost 54.8 vs. 41.2, and no-action had lower cost in the post-hoc control.
- Be ready to distinguish modeled battery/temperature from hardware measurements.
- Do not describe the post-hoc controls as confirmatory or the scoping search as systematic.
- Confirm all authors agree with the exact title, claims, author details, and AI-use disclosure before any submission.
