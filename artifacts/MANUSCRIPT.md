# Action-Aware Evaluation of Safety-Constrained Edge Descheduling for Kubernetes-Class Clusters: A Seeded Simulator Study

> **Archive note:** This earlier Markdown draft contains superseded results and protocol text. Use [IEEE_PAPER.tex](IEEE_PAPER.tex) as the current manuscript, [RESEARCH_SUMMARY.md](RESEARCH_SUMMARY.md) for the current results, and the `ieee-extension-*` bundles for the fresh-seed replication and exploratory policy controls. The `ieee-final-*` bundles preserve the initial study and stress profile.

**Author(s):** To be completed  
**Affiliation(s):** To be completed  
**Manuscript status:** Evidence-based working draft; not submission-ready until the safety and evaluation gaps in Section 7 are addressed.

![Graphical abstract: closed-loop edge descheduling study and principal result](figures/manuscript-graphical-abstract.png)

**Graphical abstract.** The evaluated loop predicts load, selects a gated intervention, applies a reactive simulator effect, and measures forecast and control outcomes.

## Abstract

Edge schedulers operate under changing workloads and limited battery and thermal budgets. A controller that changes workload placement or capacity also changes the telemetry used by its predictor, so forecasting accuracy alone may not characterize control quality. This study evaluates SmartEdgeScheduler, a lightweight predictor–controller prototype for Kubernetes-class edge workloads, in a seeded reactive simulator. The main configuration combines an online long short-term memory (LSTM) load predictor, a DQN-style policy, rule-based action gating, and a three-tick intervention cooldown. We compare the full configuration with a moving-average predictor and heuristic controller over ten seed labels and 200 ticks per run. The reported mean CPU-load MAE is 7.1923 percentage points for the full configuration and 8.4911 for the baseline; the full configuration has lower MAE in all ten seed-labelled comparisons. Mean RMSE is 8.8996 versus 10.5202. The repository reports a two-sided exact sign-test value of 0.001953 and a paired t-based 95% interval of 0.8540–1.7437 percentage points for MAE improvement. The full configuration also has lower intervention cost, while its pooled three-tick post-action MAE (9.4489) is slightly higher than the baseline value (9.3287). A separate static five-seed, 500-tick result reverses the forecasting comparison and shows substantially more interventions. These findings support a protocol-specific simulator result, not a general safety or production-Kubernetes claim. The current action gate does not establish a hard safety invariant, the predictor is not action-conditioned, and migration evidence is sparse. We identify matched-trace evaluation, action-conditioned modeling, explicit disruption constraints, and cluster-backed validation as necessary next steps.

**Keywords:** edge computing; Kubernetes; descheduling; workload prediction; reinforcement learning; safe control; action-aware evaluation; reproducibility

## 1. Introduction

Kubernetes scheduling research spans initial placement, capacity adjustment, and the rescheduling of running workloads. The native kube-scheduler selects a node for a newly created unscheduled Pod, while its Scheduling Framework exposes plugin extension points for changing or scoring placement decisions [1]. Repeatedly evicting already-running Pods is operationally closer to the Kubernetes Descheduler, whose policy plugins identify workloads for eviction and impose configurable eviction limits [2]. Pod Disruption Budgets (PDBs) further constrain voluntary disruptions through the Eviction API [3]. These distinctions matter because an edge controller that repeatedly observes and acts on running workloads should not be described as a replacement for kube-scheduler.

Learning-based scheduling is already an active area. EdgeTimer combines hierarchical and safe multi-agent deep reinforcement learning with adaptive decision timescales and evaluates Kubernetes scheduling rules using production traces [4]. EPRS reports a reinforcement-learning scheduler evaluated in a Kubernetes edge cluster using multidimensional resource signals [5]. KMPS combines learning-based scheduling and orchestration for Kubernetes edge-cloud systems and reports evaluation with real workloads [6]. These studies make a broad novelty claim such as “the first safe reinforcement-learning scheduler for Kubernetes edge clusters” untenable. Safe reinforcement learning also has established constrained-policy formulations; for example, Constrained Policy Optimization explicitly treats constraints as distinct from reward shaping [7].

A narrower empirical question remains relevant to this project: when a controller’s resize or migration decisions alter subsequent telemetry, do forecasting, intervention cost, and safety indicators move together, or does aggregate prediction error hide action-related degradation? Recent action-conditioned time-series work emphasizes that factual forecast accuracy, intervention fidelity, and decision quality are different evaluation targets [8]. SmartEdgeScheduler currently measures errors after actions but does not condition its predictor on the action or estimate counterfactual outcomes. We therefore frame the contribution as an action-aware evaluation of a learning-based descheduling prototype, rather than as a new action-conditioned forecasting method or a proven safe scheduler.

This paper addresses three questions. **RQ1:** In the repository’s reactive simulator, how does the full predictor–controller configuration compare with the moving-average/heuristic baseline on CPU-load forecasting error across ten seed labels? **RQ2:** How do intervention, safety-score, and battery/thermal indicators differ between configurations? **RQ3:** Does stratifying prediction error into normal and post-action windows reveal behavior concealed by the pooled metric? The analysis also contrasts a separate static simulator result to test whether the positive reactive result generalizes across evaluation modes.

## 2. Related Work and Gap Analysis

Kubernetes already supports multiple scheduling and descheduling mechanisms. Scheduler plugins such as Trimaran consume utilization measurements to influence node scoring at placement time [9]. The Descheduler handles subsequent rebalancing through eviction policies and configurable limits [2]. PDBs protect availability during voluntary disruptions when the Eviction API is used [3]. Thus, a defensible research gap cannot be defined as “Kubernetes lacks load-aware placement, descheduling, or disruption controls.” The project’s relevant distinction is the closed-loop evaluation of repeated actions and their effect on subsequent measurements.

Prior learning-based systems also occupy much of the broad edge-scheduling space. EdgeTimer addresses safe multi-agent control and adaptive timescales, and evaluates across Kubernetes rules and production traces [4]. EPRS combines experience prioritization with multidimensional resource state and reports a real Kubernetes edge-cluster implementation [5]. KMPS addresses cross-cluster coordination, invalid-target filtering, and multi-timescale scheduling [6]. Their objectives and architectures differ from this prototype, but they demonstrate that reinforcement learning, safety mechanisms, and Kubernetes edge integration are not novel in isolation. A final novelty claim would require a systematic review and a task-aligned comparison of methods, constraints, signals, and testbeds.

The paper’s narrower gap is the joint reporting of forecasting error, intervention frequency/cost, battery/thermal indicators, and post-action forecast error for a compact, seed-controlled descheduling loop. This is a **candidate empirical gap**, not a claim that no prior work has reported any of these measures. The present implementation only observes factual post-action errors; unlike action-conditioned world models, it does not estimate what telemetry would have occurred under an alternative action [8]. Its value is therefore diagnostic: it shows why overall MAE should be accompanied by action-stratified and control-quality measures.

| Area | What established work already provides | What this study evaluates | Remaining gap |
|---|---|---|---|
| Initial placement | Kubernetes scheduler plugins and load-aware scoring [1, 9] | Repeated control over simulated running workloads | No native scheduler plugin or placement benchmark |
| Descheduling and disruption | Policy-driven Pod eviction, eviction limits, and PDB semantics [2, 3] | Simulated `IGNORE`, `RESIZE`, and `MIGRATE` actions; a separate read-only PDB preflight | PDB preflight is not called by the policy; no eviction experiment was run |
| RL for edge/Kubernetes | Safe multi-agent, multi-timescale, and Kubernetes-tested systems [4–6] | LSTM predictor plus a compact DQN-style online controller | No evidence of algorithmic superiority over those methods |
| Action-aware forecasting | Recent work separates factual prediction from intervention and decision quality [8] | Three-tick post-action error accounting | Predictor has no action input; there are no counterfactual rollouts |
| Battery, heat, disruption | Safe RL and operational cluster mechanisms motivate explicit constraints [3, 7] | Synthetic battery and thermal state plus heuristic gates | No formal constraint guarantee, calibrated physical model, or validated workload SLO |

## 3. System and Methods

### 3.1. Prototype under study

The system consumes a ten-sample CPU history and forms a state vector (s_t = [u_t, \hat{u}_t, b_t, T_t]), where (u_t) is mean simulated Pod CPU utilization, \(\hat{u}_t\) is predicted utilization, (b_t) is simulated battery level, and (T_t) is simulated temperature. The predictor is a single 32-unit LSTM layer followed by a dense output. Inputs are scaled to [0, 1], and the prediction blends the model output with a moving-average fallback. The LSTM is updated online with a bounded replay buffer and a sampled batch; during the first six observations the moving average is used while data accumulate.

The control action is one of `IGNORE`, `RESIZE`, or `MIGRATE`. The main configuration uses a three-layer feed-forward Q network with 24 hidden units per layer and online one-step temporal-difference updates. It begins with a heuristic fallback, then selects actions using an epsilon-greedy policy. A three-tick cooldown limits repeated interventions. The comparator uses a moving-average predictor and the original heuristic fallback policy; it disables LSTM and DQN learning. The comparison therefore measures the full configuration against the baseline as a package. It does not isolate the causal contribution of the predictor, policy, or action gate.

The controller applies an action-admissibility function before execution. Its default thresholds include CPU utilization of 72% or predicted utilization of 75% for resizing, and CPU of 90% or predicted utilization of 88% for migration. Battery below 20% or temperature above 75 °C is also treated as a “critical” state in the same predicate that permits migration. Consequently, the implemented rule can map low battery or high temperature to `MIGRATE`; it is not a hard safety invariant and should not be called a formally safe policy. The reported zero battery-critical and thermal-violation ticks are simulator observations, not a proof that the gate prevents those states.

### 3.2. Reactive simulator and actions

The CPU simulator generates three Pod-level utilization series from a seeded stochastic signal with sinusoidal variation and occasional load spikes. In reactive mode, a resize subtracts 15 CPU percentage points for approximately four ticks and reduces battery by two percentage points. A migration creates a one-tick CPU spike, then subtracts 25 points for approximately six ticks, reduces battery by five points, and raises temperature by five degrees. Battery then drains with CPU load and recharges slowly during low load; temperature rises with sustained CPU load and cools toward a modeled ambient temperature. These are application-specific simulator rules, not measurements calibrated to an edge device.

The `MIGRATE` action in the simulator is an abstract intervention. In the Kubernetes integration, the corresponding operation is a Pod eviction through the `policy/v1` Eviction API, after which Kubernetes may recreate the Pod according to its controller. This implementation does not perform live state migration. Cluster writes are disabled unless explicitly enabled. The repository’s PDB preflight is read-only; it is not integrated into the controller’s action-selection path. Accordingly, no cluster-backed scheduler performance or PDB-aware action result is included in this paper.

### 3.3. Experimental protocol

The primary comparison uses the saved reactive-simulator aggregate at `artifacts/comparisons/reactive-final-main-vs-baseline-10seed-200t-2026-11-17/aggregate.json`. It contains ten seed labels (7, 21, 42, 84, 1337, 2027, 4099, 8191, 16381, and 32749), 200 ticks per run, and a configured 1 ms inter-tick sleep. It runs the main configuration against the heuristic/moving-average baseline. The 1 ms value is a sleep setting, not a measured control-loop latency: model fitting and cluster/API work occur synchronously within each tick, and wall-clock tick latency was not benchmarked. Runs used Node.js v24.14.1 on Windows x64; the TensorFlow.js native Node backend was unavailable, so the JavaScript backend was used.

Both variants are deterministic for a given process seed, but they use a shared pseudorandom-number generator for workload generation, exploration, and predictor batch sampling. Since the main and baseline consume different numbers of random draws, equal seed labels do not guarantee identical exogenous CPU traces. The experiment is therefore seed-labelled, not a strict common-random-number replay of identical workloads. Future comparisons should pre-generate and replay the same exogenous trace for both variants.

The static-simulator contrast is reported separately from the primary reactive experiment. It uses the saved five-seed, 500-tick `paper-static-500t` aggregate. Static mode does not apply action effects to future telemetry; it is not pooled with the reactive study and is not treated as a replication. The prior five-seed baseline matrix is excluded from confirmatory claims because the repository’s research notes identify it as preceding seeded DQN initialization.

### 3.4. Outcomes and analysis

The primary forecast outcomes are mean absolute error (MAE) and root mean squared error (RMSE), expressed in CPU percentage points. Secondary outcomes are intervention cost, disruption cost, false-intervention count, a repository-defined safety score, battery-critical ticks, battery-depletion ticks, and thermal-violation ticks. The repository assigns intervention costs of one unit per resize and three per migration; disruption costs are one and five units, respectively. The safety score is computed as \(100 - 100P/N\), where \(P\) is twice the battery-critical tick count plus ten times battery-depletion ticks plus three times thermal-violation ticks plus false interventions, and \(N\) is the run's tick count. It is a constructed summary metric rather than a formal probability of safe operation.

Action-aware analysis partitions observations into normal periods and the three ticks following the most recent intervention. This measures forecast error on realized post-action observations; it does not evaluate counterfactual intervention outcomes. For inference, the repository reports a two-sided exact sign test over ten seed-labelled MAE differences and a paired t-based 95% confidence interval. The reported interval is 0.8540–1.7437 percentage points in favor of the full configuration. The available artifact does not document prospective registration of the hypothesis or seed set. MAE is treated here as the primary outcome for presentation; RMSE and control metrics are secondary and descriptive.

## 4. Results

### 4.1. Reactive ten-seed comparison

The full configuration achieved mean MAE 7.1923 (between-seed SD 0.3932) compared with 8.4911 (SD 0.5204) for the heuristic/moving-average baseline, an absolute reduction of 1.2989 percentage points or approximately 15.3%. It had lower MAE in all 10 seed-labelled comparisons. The exact two-sided sign-test value reported in the repository is 0.001953. Mean RMSE was 8.8996 (SD 0.5986) for the full configuration and 10.5202 (SD 0.5569) for the baseline. Figure 2 shows the per-seed values and between-seed spread.

The full configuration averaged 6.5 intervention-cost units per run versus 18.1 for the baseline. Mean disruption cost was 6.9 versus 18.3. The mean repository safety score was 99.05 versus 96.10, and the mean false-intervention count was 1.9 versus 7.8 per run. Neither variant recorded battery-critical ticks, battery-depletion ticks, or thermal-violation ticks in these runs. These simulator outcomes should not be interpreted as a safety guarantee.

| Outcome | Full configuration | Heuristic/moving-average baseline | Difference or interpretation |
|---|---:|---:|---|
| MAE, mean ± SD | 7.1923 ± 0.3932 | 8.4911 ± 0.5204 | 1.2989 pp lower; 15.3% relative reduction |
| RMSE, mean ± SD | 8.8996 ± 0.5986 | 10.5202 ± 0.5569 | 1.6206 pp lower; 10/10 seed-labelled wins |
| MAE wins by seed label | 10/10 | 0/10 | Two-sided exact sign test p = 0.001953 |
| MAE improvement, paired t-based 95% CI | 0.8540 to 1.7437 pp | — | Repository-reported interval |
| Intervention cost per run, mean ± SD | 6.5 ± 3.3747 | 18.1 ± 2.1833 | Lower for full configuration |
| Disruption cost per run, mean ± SD | 6.9 ± 4.2282 | 18.3 ± 2.6268 | Lower for full configuration |
| Safety score, mean | 99.05 | 96.10 | Repository-defined score; not a guarantee |
| False interventions per run, mean | 1.9 | 7.8 | Lower for full configuration |
| Battery-critical / depletion ticks | 0 / 0 | 0 / 0 | No observed events in this simulator protocol |
| Thermal-violation ticks | 0 | 0 | No observed events in this simulator protocol |
| Resizes / migrations across 10 runs | 59 / 2 | 178 / 1 | Migration sample is too small for robust inference |

### 4.2. Post-action error

Normal-period MAE was 6.9696 for the full configuration and 8.1915 for the baseline. During the three-tick post-action window, MAE was 9.4489 for the full configuration and 9.3287 for the baseline. Thus, the main system’s aggregate advantage does not extend to this post-action slice: its observed error was 0.1202 percentage points higher. The sample sizes differ substantially because the baseline intervened more often: the pooled ten-run data contain 183 post-action tick observations for the full configuration and 537 for the baseline. Only two main-configuration migrations occurred across the ten runs. Figure 3 shows both the MAE values and the pooled observation counts. These unequal, policy-dependent windows do not support a causal comparison of intervention effects, but they identify a concrete diagnostic target for a better matched-trace experiment.

![Paired per-seed MAE and RMSE for the full configuration and baseline](figures/manuscript-paired-metrics.png)

**Figure 2.** Per-seed forecast error under the reactive simulator. Grey segments connect equal seed labels; because random-number consumption differs by variant, they do not represent identical exogenous CPU traces. Diamonds and whiskers show mean and between-seed standard deviation.

![Normal-period and post-action MAE with pooled observation counts](figures/manuscript-action-windows.png)

**Figure 3.** MAE in normal observations and in the three ticks after the latest action. Labels show pooled observation counts across ten runs; action-window counts differ because intervention rates differ.

### 4.3. Static-protocol contrast

The separate five-seed, 500-tick static result does not reproduce the reactive advantage. In that protocol the full configuration had MAE 8.8944 versus 8.1988 for the baseline and RMSE 11.7440 versus 10.0292. It won MAE in only one of five seed comparisons and RMSE in none. Mean intervention cost was 316.6 versus 59.4. This contrast is not pooled with the reactive experiment because the workloads, horizons, and simulator modes differ. It does show that the current result is protocol-dependent and that more intervention is not automatically associated with better forecasting or control outcomes.

## 5. Discussion

For the saved reactive protocol, the full predictor–controller package is associated with lower forecast error and lower measured intervention cost than the heuristic/moving-average baseline. The direction of the MAE difference is consistent across all ten seed labels, and the reported sign-test result is small. This is useful evidence that the reactive evaluation can distinguish controller configurations while tracking prediction, cost, and safety indicators together.

The result does not establish that the DQN policy caused the improvement. The main and baseline configurations differ in both predictor and controller behavior, and no final reactive predictor-only ablation or seed-controlled comparison against no-action, HPA-like, and conservative policies is available in the reported primary aggregate. The earlier five-seed matrix is exploratory because it predates seeded DQN initialization. The static-protocol reversal further cautions against generalizing the result beyond the specified simulator and workload.

The action-stratified metrics expose a second important finding. The learned configuration is substantially better during normal periods, but not during the immediate post-action window. This aligns with recent work distinguishing factual prediction from intervention fidelity and decision quality [8]. However, this study only stratifies realized observations by recent action. It does not train an action-conditioned predictor, test alternative actions from identical initial states, or quantify counterfactual action effects. The phrase “action-aware” in this paper refers to evaluation, not model architecture.

The strongest literature-backed opportunity is therefore an evaluation and control gap, not a broad algorithmic novelty claim: to establish whether a genuinely safety-constrained, action-conditioned descheduler can improve edge operation, the experiment must use hard state/action constraints, identical exogenous traces across policies, policy-matched baselines, and workload or cluster outcomes beyond synthetic CPU prediction error. A targeted literature review indicates nearby work on safe DRL, Kubernetes edge scheduling, and intervention-aware time-series evaluation [4–8], so any claim that the exact combination is novel requires a systematic review and direct comparison.

## 6. Limitations

The results come from a hand-specified simulator with three synthetic Pods and modeled CPU, battery, and temperature effects. There are no recorded edge-device traces, service latency or throughput measurements, SLO violations, heterogeneous node placements, or power measurements. The actions are abstract effects; resize is simulated, and the Kubernetes implementation’s eviction operation is not live migration. The study consequently cannot establish operational utility on a production cluster.

The action gate is not a formal safe-RL mechanism. In particular, it treats low battery and high temperature as migration-critical conditions, and there is no demonstrated invariant that prevents further battery or temperature degradation. The repository preflight reads a scoped namespace and PDB but does not gate the controller’s action path. The controller code enumerates Pods across namespaces when cluster integration is active; target scoping and workload ownership therefore require correction before any enabled cluster experiment. Although the Eviction API is the appropriate Kubernetes mechanism for voluntary disruption and the API server consults PDB status [3], this implementation has not been tested for policy-level PDB compliance.

The main comparison bundles the learned predictor, online policy, and action gate, leaving component attribution unresolved. Seed labels are not identical workload replays because the same random stream is consumed differently by the learned and baseline variants. Ten runs provide a modest evidence base, and no prospective protocol registration is present. Post-action windows differ in size and action mix; only two migrations contribute to the full configuration’s migration count. The reported post-migration MAE must therefore be treated as descriptive, not as a robust migration estimate.

Finally, the main full-protocol result was not rerun during this manuscript preparation. The paper reports the repository’s saved aggregate and associated raw per-run artifacts. A one-seed, 30-tick smoke comparison confirmed that the current pipeline completes and writes summaries, but it does not replicate the ten-seed result. This distinction should remain explicit in any submission package.

## 7. Gap Register and Work Required Before Submission

| Priority | Gap | Evidence in this study | Work required |
|---|---|---|---|
| Critical | Safety gate is not a hard safety constraint | Low battery/high temperature are included in the predicate that admits migration; no proof or fault-injection test demonstrates constraint preservation | Redesign the action mask so unsafe states prohibit costly actions; add transition-level tests and battery/thermal boundary experiments |
| Critical | Main result not independently reproduced end-to-end in this preparation | Full ten-seed rerun was stopped for runtime; saved source aggregate remains the reported evidence | Rerun the locked ten-seed protocol with progress logging and verify output against archived aggregates |
| High | No common exogenous workload trace | Policy and predictor share a PRNG stream, and variants consume it differently | Generate each CPU/load trace once and replay it verbatim across all variants |
| High | Weak component attribution and comparator coverage | Primary ten-seed comparison changes predictor and controller together; no final reactive LSTM-only, no-action, HPA-like, or conservative comparison | Run a same-code, same-trace, multi-seed ablation and comparator matrix; correct for multiple comparisons if several primary claims are tested |
| High | Action effects are synthetic and action inputs are absent from the predictor | Predictor observes CPU history only; post-action analysis uses realized three-tick windows | Add action identity, action age, and active-effect state to the predictor; evaluate factual and counterfactual forecasts |
| High | Migration evidence is sparse | Two main migrations across ten 200-tick runs | Use the dedicated migration-stress workload across the same seeds, report event denominators and post-migration sample counts, and avoid normal-workload migration claims |
| High | Kubernetes safety/operational integration is incomplete | Read-only PDB preflight succeeded, but no eviction was performed and the preflight is not in the controller; target pod enumeration is cluster-wide | Scope namespace and selector, use policy-aware Eviction API behavior, enforce per-node/namespace limits, and validate on a disposable PDB-protected workload after a separately documented protocol |
| Medium | Outcome validity is narrow | CPU percentage error and constructed costs dominate; no latency, throughput, availability, energy, or real battery/thermal measurements | Add application-level SLOs, node diversity, telemetry provenance, and measured energy/thermal outcomes |
| Medium | Novelty claim needs a systematic comparison | Existing work already covers safe RL and Kubernetes edge scheduling [4–6] | Conduct a documented database search, compare problem/action/constraint/testbed dimensions, and state a narrow, evidence-based novelty claim |

## 8. Conclusion

This study presents a seeded, reactive-simulator evaluation of a lightweight LSTM/DQN-style edge descheduling prototype. In the saved ten-seed, 200-tick comparison, the full configuration lowers MAE and RMSE relative to a moving-average/heuristic baseline and uses fewer interventions. The post-action analysis shows that this aggregate improvement does not extend to the immediate three-tick post-action period, while the separate static experiment reports worse forecasting and much higher intervention cost for the full configuration. The evidence is therefore encouraging but protocol-specific. It does not establish a formally safe policy, migration effectiveness, or production Kubernetes benefit. The next publishable step is to correct the safety gate, compare policies on identical exogenous traces, run seed-controlled ablations and migration-stress trials, and validate scoped, PDB-aware execution on a controlled cluster.

## References

[1] Kubernetes Authors. “Kubernetes Scheduler” and “Scheduling Framework.” Kubernetes Documentation. [https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/); [https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/).

[2] Kubernetes SIGs. “Descheduler for Kubernetes.” Project documentation and source. [https://github.com/kubernetes-sigs/descheduler](https://github.com/kubernetes-sigs/descheduler).

[3] Kubernetes Authors. “Disruptions” and Pod Disruption Budgets. Kubernetes Documentation. [https://kubernetes.io/docs/concepts/workloads/pods/disruptions/](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/).

[4] Y. Hao, S. Yang, F. Li, Y. Zhang, S. Wang, and X. Ren, “EdgeTimer: Adaptive Multi-Timescale Scheduling in Mobile Edge Computing with Deep Reinforcement Learning,” in *Proceedings of IEEE INFOCOM 2024*. [https://doi.org/10.1109/INFOCOM52122.2024.10621305](https://doi.org/10.1109/INFOCOM52122.2024.10621305).

[5] S. Tan, T. Huang, E. Zhu, J. Qin, and X. Fan, “EPRS: Experience-Prioritized Reinforcement Scheduler in Edge Clusters,” *Sensors*, vol. 26, no. 4, art. 1168, 2026. [https://doi.org/10.3390/s26041168](https://doi.org/10.3390/s26041168).

[6] C. Huang, W. Tan, M. Ou, E. Yang, and Y. Li, “KMPS: A Reinforcement Learning Scheduler for Kubernetes Edge-Cloud Systems,” *IEEE Internet of Things Journal*, vol. 13, no. 8, pp. 16021–16034, 2026. [https://doi.org/10.1109/JIOT.2026.3658608](https://doi.org/10.1109/JIOT.2026.3658608).

[7] J. Achiam, D. Held, A. Tamar, and P. Abbeel, “Constrained Policy Optimization,” in *Proceedings of the 34th International Conference on Machine Learning*, PMLR 70, pp. 22–31, 2017. [https://proceedings.mlr.press/v70/achiam17a.html](https://proceedings.mlr.press/v70/achiam17a.html).

[8] “ActTime: Action-Conditioned World Modeling for Time Series,” arXiv:2610.25764, 2026. [https://arxiv.org/abs/2610.25764](https://arxiv.org/abs/2610.25764). Preprint; included as recent adjacent work, not as settled consensus.

[9] Kubernetes SIGs. “Trimaran: Load-Aware Scheduling Plugins.” [https://github.com/kubernetes-sigs/scheduler-plugins/tree/master/pkg/trimaran](https://github.com/kubernetes-sigs/scheduler-plugins/tree/master/pkg/trimaran).

## Data and Figure Provenance

Primary aggregate and per-seed JSON/CSV files are stored under `artifacts/comparisons/reactive-final-main-vs-baseline-10seed-200t-2026-11-17/` and its seed-specific sibling directories. The separate static contrast is stored under `artifacts/comparisons/paper-static-500t/`. Summary generation code is in `scripts/metrics-summary.js` and `scripts/run-multi-seed-report.js`. Figure source is `scripts/render-manuscript-figures.py`; rerun it from the repository root with `python scripts/render-manuscript-figures.py`.

The literature positioning was a focused narrative search checked on 17 November 2026, not a systematic review. Search coverage and inclusion decisions should be expanded and documented before submission. Author names, affiliations, venue-specific formatting, and a full independent replication remain to be completed.
