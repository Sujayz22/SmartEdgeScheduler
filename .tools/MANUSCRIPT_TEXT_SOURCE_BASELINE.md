# Manuscript text for humanization

> This is an editing handoff, not the publication copy. The current LaTeX manuscript and bibliography remain canonical until a revised Markdown handoff is returned.
> Rewrite the prose in your own voice. Keep each `<!-- START: ... -->` and `<!-- END: ... -->` marker unchanged and in order. Preserve every `{{CITE:...}}`, `{{REF:...}}`, and `[[...]]` token exactly. Do not rewrite numbers, equations, tables, figure captions, or the AI disclosure unless you are intentionally supplying an author-approved replacement. Do not add workspace directory paths; use the public repository/DOI placeholders where indicated.

## Title
<!-- START: title -->
Self Adaptive Container Resource Scheduler for Kubernetes Edge Nodes
<!-- END: title -->

## Abstract
<!-- START: block:abstract -->
<!-- TEXT: abstract-01 -->
Predictive controllers for edge workloads must be assessed together with the interventions they trigger, since actions can change later observations. We evaluate a lightweight predictor--controller prototype in a seeded reactive simulator and report forecast error, intervention cost, action-stratified error, and modeled battery and thermal indicators. In a fresh 20-seed paired replication of 200 ticks per run, the LSTM/DQN-style configuration achieved mean MAE 7.0608 versus 8.1894 CPU percentage points and RMSE 8.8565 versus 10.1789 for a moving-average/heuristic baseline. MAE was lower in all 20 pairs (two-sided exact sign test $p=0.000002$; paired improvement 1.1286 points, 95% $t$ interval 0.8949--1.3624); mean intervention cost was 5.2 versus 17.0 units. Across eight ten-seed saved-trace sensitivity conditions, MAE was lower in all pairs, with mean improvements of 0.81--4.89 points; stress cases still showed higher disruption cost and modeled battery or thermal events. Exploratory controls traded MAE against the repository-defined safety score, while no-action had the lowest intervention cost. One seven-hour CODEF worker trace is characterized descriptively and is not used to evaluate the controller. The evidence is conditional on a hand-specified simulator and establishes no production benefit, multi-node scheduling performance, or system-level safety.
<!-- END: block:abstract -->

**Keywords:** edge computing, Kubernetes, descheduling, workload prediction, reinforcement learning, safe control, action-aware evaluation, reproducibility


## Introduction
<!-- START: block:introduction -->
<!-- TEXT: introduction-01 -->
Kubernetes scheduling research spans initial placement, capacity adjustment, and rescheduling running workloads. The native kube-scheduler selects a node for a newly created unscheduled Pod, while the Scheduling Framework exposes plugin extension points for changing or scoring placement decisions {{CITE:kubernetesScheduler,kubernetesFramework}}. Repeatedly evicting already-running Pods is operationally closer to the Kubernetes Descheduler, whose policy plugins identify workloads for eviction and impose configurable limits {{CITE:descheduler}}. Pod Disruption Budgets (PDBs) further constrain voluntary disruptions through the Eviction API {{CITE:pdb}}. These distinctions matter because an edge controller that repeatedly observes and acts on running workloads should not be described as a replacement for kube-scheduler.

<!-- TEXT: introduction-02 -->
Learning-based scheduling is already an active area. EdgeTimer combines hierarchical and safe multi-agent deep reinforcement learning with adaptive decision timescales and evaluates Kubernetes scheduling rules using production traces {{CITE:edgetimer}}. EPRS reports a reinforcement-learning scheduler evaluated in a Kubernetes edge cluster using multidimensional resource signals {{CITE:eprs}}. KMPS combines learning-based scheduling and orchestration for Kubernetes edge-cloud systems and reports evaluation with real workloads {{CITE:kmps}}. These studies make a broad novelty claim such as “the first safe reinforcement-learning scheduler for Kubernetes edge clusters” untenable. Safe reinforcement learning also has established constrained-policy formulations; for example, Constrained Policy Optimization treats constraints as distinct from reward shaping {{CITE:cpo}}.

<!-- TEXT: introduction-03 -->
A recent review surveys Kubernetes scheduling from cloud to edge {{CITE:kubernetesSurvey}}, but our own search is a structured rapid scoping search rather than a systematic review; its protocol and limits are documented in [[SUPPLEMENT: literature-search protocol and evidence map; add public URL or DOI]]. Search results include K8sSim, which compares simulator results with real-cluster outcomes using Alibaba traces {{CITE:k8ssim}}; Kinitos, which evaluates network-aware scheduling and descheduling on an ARM64 testbed {{CITE:kinitos}}; and CosmoSpan, which evaluates edge-cloud scheduling/rescheduling in simulation and validates a scenario on a physical multi-cluster deployment {{CITE:cosmospan}}. These precedents reinforce that broad novelty claims and simulation-fidelity claims are not warranted here. The defensible question is narrower: under this prototype's specified model, how do forecasts, intervention costs, and modeled state indicators move together when actions alter later telemetry? Action-conditioned time-series research distinguishes factual forecast accuracy, intervention fidelity, and decision quality {{CITE:acttime}}. This study measures realized post-action errors but does not condition its predictor on actions or estimate counterfactual outcomes.

<!-- TEXT: introduction-04 -->
This paper addresses five questions. RQ1 asks whether the full predictor--controller configuration outperforms a moving-average/heuristic baseline on CPU-load forecasting error in a fresh 20-seed paired replication. RQ2 examines intervention, battery, thermal, and repository-defined safety indicators. RQ3 asks whether normal-period and post-action error differ. RQ4 uses exploratory same-seed comparisons against threshold-based and no-action policies to test whether the main result depends on the original heuristic baseline. RQ5 examines whether the paired error contrast persists when selected action and battery assumptions are changed while exogenous input traces are held fixed.

<!-- END: block:introduction -->

## Related Work and Gap Analysis
<!-- START: block:related-work-and-gap-analysis -->
<!-- TEXT: related-work-and-gap-analysis-01 -->
Kubernetes already supports multiple scheduling and descheduling mechanisms. Scheduler plugins such as Trimaran consume utilization measurements to influence node scoring at placement time {{CITE:trimaran}}. The Descheduler handles subsequent rebalancing through eviction policies and configurable limits {{CITE:descheduler}}. PDBs protect availability during voluntary disruptions when the Eviction API is used {{CITE:pdb}}. A defensible gap cannot be defined as Kubernetes lacking load-aware placement, descheduling, or disruption controls. The relevant distinction here is closed-loop evaluation of repeated actions and their effect on subsequent measurements.

<!-- TEXT: related-work-and-gap-analysis-02 -->
Prior learning-based systems occupy much of the broad edge-scheduling space. EdgeTimer evaluates safe multi-agent control and adaptive timescales with production traces {{CITE:edgetimer}}; EPRS reports a Raspberry Pi 5 Kubernetes edge-cluster implementation {{CITE:eprs}}; KMPS addresses cross-cluster coordination {{CITE:kmps}}. Kinitos and CosmoSpan further demonstrate testbed-based Kubernetes scheduling and rescheduling evaluation {{CITE:kinitos,cosmospan}}. Their objectives differ from this prototype, but they show that reinforcement learning, edge integration, and descheduling are not novel in isolation. Our structured search is not exhaustive and does not support a claim that the precise combination in this study is novel.

<!-- TEXT: related-work-and-gap-analysis-03 -->
The study's limited contribution is an empirical report of forecast error, intervention frequency and cost, modeled battery/thermal indicators, and post-action error for one compact simulator policy package. It does not claim that prior work omits these measures collectively or individually. The system observes factual post-action errors but does not estimate telemetry under alternative actions {{CITE:acttime}}. Its result is diagnostic and conditional on the simulator assumptions.

<!-- TEXT: related-work-and-gap-analysis-04 -->
**Table (tab:positioning; preserve its data and layout):** Positioning Against Adjacent Systems

<!-- END: block:related-work-and-gap-analysis -->

### Prototype
<!-- START: block:prototype -->
<!-- TEXT: prototype-01 -->
The system consumes a ten-sample CPU history and forms state $s_t=[u_t,\hat{u}_t,b_t,T_t]$, where $u_t$ is mean simulated Pod CPU utilization, $\hat{u}_t$ is predicted utilization, $b_t$ is simulated battery level, and $T_t$ is simulated temperature. The predictor is a single 32-unit LSTM layer followed by a dense output. Inputs are scaled to $[0,1]$, and prediction blends the model output with a moving-average fallback. The LSTM is updated online with a bounded replay buffer and sampled batch; during the first six observations the moving average is used while data accumulate.

<!-- TEXT: prototype-02 -->
The action set is $\mathcal{A}=\{IGNORE,RESIZE,MIGRATE\}$. The main configuration uses a three-layer feed-forward Q network with 24 hidden units per layer and online one-step temporal-difference updates. It begins with a heuristic fallback, then selects actions using an epsilon-greedy policy. A three-tick cooldown limits repeated interventions. The comparator uses a moving-average predictor and the original heuristic fallback policy, with LSTM and DQN learning disabled. Thus, the comparison measures the full configuration against the baseline as a package; it does not isolate the causal contribution of the predictor, policy, or action gate.

<!-- TEXT: prototype-03 -->
The controller applies an action-admissibility function before execution. Default thresholds include CPU utilization of 72% or predicted utilization of 75% for resizing, and CPU of 90% or predicted utilization of 88% for migration. A hard state/action mask now rejects resize and migration if battery is below 20% or temperature exceeds 75$^\circ$C. The mask prevents the controller's modeled intervention costs from being incurred at those thresholds, but it does not ensure recovery from an unsafe state or provide a system-level safety guarantee. Zero violation ticks in the reported runs are simulator outcomes, not formal verification.

<!-- TEXT: prototype-04 -->
**Figure caption (fig:workflow; preserve the figure itself):** Closed-loop study workflow. A predictor and gated controller act on simulated edge telemetry; actions modify later simulator observations, and the evaluation records prediction and control metrics. The result is simulator evidence only and does not imply a formal safety guarantee.

<!-- END: block:prototype -->

### Reactive Simulator and Actions
<!-- START: block:reactive-simulator-and-actions -->
<!-- TEXT: reactive-simulator-and-actions-01 -->
The CPU simulator generates three Pod-level utilization series from a seeded stochastic signal with sinusoidal variation and occasional load spikes. In reactive mode, resize subtracts 15 CPU percentage points for approximately four ticks and reduces battery by two percentage points. Migration creates a one-tick CPU spike, then subtracts 25 points for approximately six ticks, reduces battery by five points, and raises temperature by five degrees. Battery drains with CPU load and recharges slowly during low load; temperature rises with sustained CPU load and cools toward modeled ambient temperature. These are simulator rules, not measurements calibrated to an edge device.

<!-- TEXT: reactive-simulator-and-actions-02 -->
The simulator's MIGRATE action is an abstract intervention. In the Kubernetes integration, the corresponding operation is a Pod eviction through the policy/v1 Eviction API, after which Kubernetes may recreate the Pod according to its controller. This implementation does not perform live state migration. Cluster writes are disabled unless explicitly enabled. The PDB preflight is read-only and is not integrated into action selection. No cluster-backed scheduler-performance or PDB-aware policy result is included here.

<!-- END: block:reactive-simulator-and-actions -->

### Experimental Protocol
<!-- START: block:experimental-protocol -->
<!-- TEXT: experimental-protocol-01 -->
The initial comparison used ten seed values (7, 21, 42, 84, 1337, 2027, 4099, 8191, 16381, and 32749). We then ran a fresh 20-seed paired replication using seed labels 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031, 50033, 50037, 50041, 50047, 50051, 50053, 50057, 50059, 50063, and 50069. Each run used 200 ticks and zero inter-tick sleep. Additional post-hoc control comparisons used the first ten seeds of this replication. Runtime latency was not benchmarked. Runs used Node.js v24.14.1 on Windows x64; the TensorFlow.js native Node backend was unavailable, so the JavaScript backend was used.

<!-- TEXT: experimental-protocol-02 -->
Workload innovations, policy exploration, and predictor replay sampling use separate pseudorandom streams. For each paired seed, variants receive the same exogenous workload innovations, while the LSTM variants receive the same replay-sampling sequence. In reactive mode, realized CPU observations can diverge because interventions alter the simulated system state; the paired-seed design controls exogenous randomness without forcing identical outcomes. The replication seed set and 200-tick horizon were selected during manuscript preparation and were not prospectively preregistered. The two additional policy controls are exploratory, use ten seed pairs, and have no multiplicity adjustment.

<!-- TEXT: experimental-protocol-03 -->
For simulator-assumption sensitivity, we exported and saved the three pre-action CPU inputs for each tick, seed, and profile. Main and baseline variants replay the same trace while their actions affect subsequent observations. The matrix uses ten shared seeds in each of two profiles (normal and migration stress), and varies one assumption family at a time: halve both action effect and duration; increase modeled action battery costs and the migration temperature surcharge by 50%; or double CPU-driven battery drain. The base setting is included as a replay check. These hand-selected perturbations probe dependence on model choices; they are not calibration intervals. Continuous temperature gain is not varied in this matrix. Commands, inputs, and outputs are listed in [[SUPPLEMENT: reproducibility protocol; add public URL or DOI]].

<!-- END: block:experimental-protocol -->

### Outcomes and Analysis
<!-- START: block:outcomes-and-analysis -->
<!-- TEXT: outcomes-and-analysis-01 -->
Primary forecast outcomes are mean absolute error (MAE) and root mean squared error (RMSE), in CPU percentage points:

<!-- TEXT: outcomes-and-analysis-02 -->
**Equations (preserve unchanged in the LaTeX source).**

<!-- TEXT: outcomes-and-analysis-03 -->
Secondary outcomes are intervention cost, disruption cost, false-intervention count, a repository-defined safety score, battery-critical ticks, battery-depletion ticks, and thermal-violation ticks. Intervention costs are one unit per resize and three per migration; disruption costs are one and five units, respectively. The safety score is $100-100P/N$, where $P$ is twice the battery-critical count plus ten times battery-depletion ticks plus three times thermal-violation ticks plus false interventions, and $N$ is run length. This constructed metric is not a probability of safe operation.

<!-- TEXT: outcomes-and-analysis-04 -->
Action-aware analysis partitions observations into normal periods and the three ticks following the most recent intervention. It measures error on realized post-action observations, not counterfactual outcomes. The seed is the unit of analysis. The primary contrast is the paired run-level MAE difference; we report its paired-$t$ 95% confidence interval and a two-sided exact sign test. The interval is recomputed by [[PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED]] Prospective registration of the hypothesis or seed set is not documented. MAE is the primary outcome; RMSE and control metrics are secondary and descriptive.

<!-- END: block:outcomes-and-analysis -->

### Independent 20-Seed Replication
<!-- START: block:independent-20-seed-replication -->
<!-- TEXT: independent-20-seed-replication-01 -->
In the fresh seed set, mean MAE was 7.0608 (between-seed SD 0.6290) for the full configuration and 8.1894 (SD 0.5394) for the heuristic/moving-average baseline, an absolute reduction of 1.1286 CPU percentage points (13.8%). MAE was lower in all 20 paired runs (two-sided exact sign-test $p=0.000002$); the paired improvement was 1.1286 points (95% paired-$t$ confidence interval: 0.8949--1.3624). Mean RMSE was 8.8565 (SD 0.7356) versus 10.1789 (SD 0.6503), also lower in all 20 pairs.

<!-- TEXT: independent-20-seed-replication-02 -->
The full configuration averaged 5.2 intervention-cost units per run versus 17.0 for the baseline. Mean disruption cost was 5.4 versus 17.1. Mean repository-defined safety score was 99.30 versus 96.75, with 1.4 versus 6.5 false interventions per run. Neither variant recorded battery-critical, battery-depletion, or thermal-violation ticks. These outcomes are conditional on the simulator and do not establish safety. Table~{{REF:tab:results}} summarizes the replication.

<!-- TEXT: independent-20-seed-replication-03 -->
**Table (tab:results; preserve its data and layout):** Independent Reactive-Simulator Replication Across Twenty Seed-Labelled Runs

<!-- END: block:independent-20-seed-replication -->

### Post-Action Error
<!-- START: block:post-action-error -->
<!-- TEXT: post-action-error-01 -->
In the fresh-seed replication, mean per-run normal-period MAE was 6.9241 for the full configuration and 7.9258 for the baseline. In the three-tick post-action window, mean per-run MAE was 8.8229 and 8.9740; the pooled buckets contained 300 and 1,014 observations. Across the initial and replication protocols, action-window differences are policy-dependent and vary by seed set; they are descriptive, not a causal estimate of intervention effects. Only two and one migrations occurred in the replication, so migration-specific error remains too sparsely sampled for inference.

<!-- END: block:post-action-error -->

### Exploratory Policy Controls
<!-- START: block:exploratory-policy-controls -->
<!-- TEXT: exploratory-policy-controls-01 -->
On the first ten seeds of the replication, the full configuration had lower MAE than both additional controls in all paired runs. Against the threshold-based hpa_like policy, MAE was 7.1514 versus 8.1254 (mean paired improvement 0.9740 points, 95% CI 0.6023--1.3458; exact sign-test $p=0.001953$). Against no_action, MAE was 7.1514 versus 8.2917 (improvement 1.1404, 95% CI 0.8475--1.4332; $p=0.001953$). These are post-hoc robustness checks on a shared ten-seed subset, not independent confirmatory tests.

<!-- TEXT: exploratory-policy-controls-02 -->
The threshold policy's mean intervention cost was 12.7 units per run versus 5.5 for the full configuration; no-action cost was 0.6 versus 5.5. Both controls had a mean repository-defined safety score of 100, compared with 99.2 for the full configuration, because the full policy made more false interventions. Thus the MAE advantage did not dominate every operational metric. The controls use moving-average prediction and different action rules, so these comparisons do not isolate a single algorithmic component.

<!-- TEXT: exploratory-policy-controls-03 -->
**Table (tab:controls; preserve its data and layout):** Exploratory Policy Controls on Ten Shared Seeds

<!-- END: block:exploratory-policy-controls -->

### Paired Predictor-Only Ablation
<!-- START: block:paired-predictor-only-ablation -->
<!-- TEXT: paired-predictor-only-ablation-01 -->
To estimate the learned control path's contribution, we compare the full configuration with an LSTM predictor and heuristic policy on the same ten seeds and workload innovations. Mean MAE was 7.2094 (SD 0.4057) for the full configuration and 7.6463 (SD 0.4410) for predictor-only control. The paired improvement was 0.4369 points (95% CI 0.1300--0.7439; exact two-sided sign-test $p=0.021484$), with nine of ten MAE wins. RMSE was 8.9516 versus 9.5448, lower in all ten pairs. Mean intervention cost was 6.5 versus 17.6 units. This is an incremental package comparison within the simulator; it does not isolate the Q-network or establish external validity.

<!-- TEXT: paired-predictor-only-ablation-02 -->
**Table (tab:ablation; preserve its data and layout):** Paired Full-Controller and Predictor-Only Ablation

<!-- END: block:paired-predictor-only-ablation -->

### Migration-Stress Profile
<!-- START: block:migration-stress-profile -->
<!-- TEXT: migration-stress-profile-01 -->
To increase the number of simulated migration events, we ran a separate five-seed, 200-tick reactive profile with recurring high-load intervals. This is a descriptive stress experiment and is not pooled with the normal-load primary comparison. The full configuration recorded 46 simulated MIGRATE actions across five runs, compared with 18 for the baseline; mean disruption cost was 54.8 versus 41.2 units. MAE and RMSE were lower in all five paired seeds, but the exact two-sided sign-test value for MAE is $p=0.0625$, and the small exploratory sample does not support a confirmatory claim. The stress profile also crossed the battery-critical threshold: there were 57 such ticks for the full configuration and 150 for the baseline, with minimum battery 14.4% and 13.7%, respectively. No depletion or thermal-violation ticks occurred. The action mask blocks additional resize/migration after the battery threshold is crossed; it cannot prevent the simulator's underlying load-driven battery drain or guarantee recovery.

<!-- TEXT: migration-stress-profile-02 -->
**Table (tab:stress; preserve its data and layout):** Exploratory Reactive Migration-Stress Results (Five Seeds, 200 Ticks Each)

<!-- END: block:migration-stress-profile -->

### Sensitivity to Simulator Assumptions
<!-- START: block:sensitivity-to-simulator-assumptions -->
<!-- TEXT: sensitivity-to-simulator-assumptions-01 -->
Replaying identical exogenous inputs, the full configuration had lower MAE in all ten paired seeds for every tested assumption/profile combination. Mean paired MAE improvement ranged from 0.8107 to 4.8863 CPU percentage points; each row's exact sign test was $p=0.001953$ before any cross-row multiplicity adjustment. The improvement persisted when action effect and duration were halved. Changing action costs did not change the normal-profile MAE because the realized action policy was unchanged; it affected intervention-cost and battery/thermal accounting. Table~{{REF:tab:sensitivity}} reports the paired error contrast and selected modeled outcomes.

<!-- TEXT: sensitivity-to-simulator-assumptions-02 -->
The migration-stress results show material tradeoffs. The learned configuration had higher mean disruption cost than baseline in each of the four conditions. Under weak action effects, it also recorded 0.9 thermal-violation ticks per run on average; with doubled battery drain, the baseline had 1.4 battery-depletion ticks per run on average while the learned configuration had none. Battery-critical ticks remained frequent in several stress settings for both policies, and these results depend on the synthetic profiles and assumed action response. They do not support an overall safety or operational-superiority claim.

<!-- TEXT: sensitivity-to-simulator-assumptions-03 -->
**Table (tab:sensitivity; preserve its data and layout):** Paired Comparison Under Saved Exogenous Traces and Selected Simulator Assumptions (Ten Seeds per Row)

<!-- TEXT: sensitivity-to-simulator-assumptions-04 -->
**Figure caption (fig:paired; preserve the figure itself):** Per-seed MAE and RMSE in the reactive simulator. Grey segments pair seed labels. Variants share workload innovations, while observed CPU can diverge through action effects. Diamonds and whiskers show mean and between-seed standard deviation.

<!-- TEXT: sensitivity-to-simulator-assumptions-05 -->
**Figure caption (fig:actions; preserve the figure itself):** MAE during normal periods and the three ticks after the latest action in the 20-seed replication. Labels give pooled observation counts.

<!-- END: block:sensitivity-to-simulator-assumptions -->

### CODEF Worker-Trace Characterization
<!-- START: block:codef-worker-trace-characterization -->
<!-- TEXT: codef-worker-trace-characterization-01 -->
To characterize an external workload trace without treating correlated time points as independent runs, we imported the detailed Experiment 3 CPU and memory exports from CODEF {{CITE:codefDataset}}. Timestamp-aligned exports formed seven consecutive one-hour segments, merged into one worker-level series with 5,040 unique samples, predominantly at five-second cadence with one ten-second gap. CPU utilization was computed as $100%-Idle$, and memory utilization as $Used/Total$. CPU mean, median, 95th percentile, and maximum were 30.97%, 13.90%, 92.05%, and 99.95%, respectively; 14.48% of samples were at or above 80% CPU. Memory mean, 95th percentile, and maximum were 38.00%, 39.11%, and 41.47%, with no samples at or above 70%. This single controlled-experiment worker trace demonstrates substantial CPU variation alongside comparatively stable memory use. It is descriptive only: the exports do not provide worker identity or CPU core capacity, so this analysis does not evaluate placement, migration, or scheduler benefit and is not pooled with the simulator's seed-level results.

<!-- END: block:codef-worker-trace-characterization -->

## Discussion
<!-- START: block:discussion -->
<!-- TEXT: discussion-01 -->
The fresh 20-seed paired replication supports a lower forecast error and intervention cost for the full package than the heuristic/moving-average baseline under this simulator. On the shared ten-seed control subset, the full package also has lower MAE than threshold-based and no-action controls, but the controls achieve a slightly higher constructed safety score and no-action has the lowest intervention cost. The predictor-only ablation on the original ten seeds favors the full package in nine pairs, while remaining unable to isolate individual components. In the five-seed stress profile, the full configuration produces fewer battery-critical ticks but incurs higher disruption cost while generating more simulated migrations. The outcomes therefore vary by metric and workload; no single constructed score should replace separate reporting.

<!-- TEXT: discussion-02 -->
The full-versus-baseline contrast is a package comparison. The separate paired predictor-only ablation compares the DQN/LSTM configuration with the same predictor and heuristic policy while holding seed and exogenous workload innovations fixed. It narrows the attribution question but does not isolate action-mask effects or prove policy value outside this simulator.

<!-- TEXT: discussion-03 -->
In the fresh-seed replication, error was lower for the full package in both normal and post-action windows, but the post-action windows contain different numbers and types of interventions and this pattern did not hold in the initial ten-seed comparison. This is consistent with the distinction between factual prediction, intervention fidelity, and decision quality {{CITE:acttime}}. The study only stratifies realized observations by recent action: it does not train an action-conditioned predictor, test alternative actions from identical initial states, or quantify counterfactual action effects. The term action-aware refers to evaluation, not model architecture.

<!-- TEXT: discussion-04 -->
The literature supports an evaluation contribution only at a narrow, provisional level. Simulator comparisons should be calibrated against real-cluster outcomes where feasible, as demonstrated by K8sSim, while edge scheduling/rescheduling studies such as Kinitos and CosmoSpan include physical testbed evidence {{CITE:k8ssim,kinitos,cosmospan}}. This work does not calibrate its simulator or evaluate policy behavior on a physical edge cluster. Two short, single-node Kind smoke checks confirm only that the controller can ingest idle-Pod metrics and a capped CPU probe (about 200m); actions were disabled and these runs are excluded from policy results. A systematic database search and direct task-aligned review remain necessary before making a novelty claim.

<!-- END: block:discussion -->

## Limitations and Validation Gaps
<!-- START: block:limitations-and-validation-gaps -->
<!-- TEXT: limitations-and-validation-gaps-01 -->
The policy results come from a hand-specified simulator with three synthetic Pods and modeled CPU, battery, and temperature effects. We add a descriptive CODEF worker-level time series, but it lacks verified worker identity and CPU core capacity and is not used to evaluate the policy. There are no measurements of service latency or throughput, SLO violations, heterogeneous node placements, or power. Resize is simulated, and the Kubernetes implementation's eviction operation is not live migration. The study cannot establish operational utility on a production cluster.

<!-- TEXT: limitations-and-validation-gaps-02 -->
The revised action mask prohibits resize and migration when battery is below 20

<!-- TEXT: limitations-and-validation-gaps-03 -->
The main comparison bundles predictor, policy, and action gate, so it cannot attribute the full-package contrast to any component. The same-seed predictor-only ablation contrasts the learned control package but does not isolate the action mask or establish external validity. Workload innovations are matched by seed, but feedback causes realized traces to differ across reactive policies. The 20-seed replication improves precision but was selected during manuscript preparation rather than prospectively preregistered. The threshold and no-action controls use only ten shared seeds and are post-hoc, without multiplicity adjustment. The normal-load replication contains only two versus one migration; the five-seed stress protocol contains more migration events but remains exploratory, and its outcomes depend on the hand-specified stress profile. Versioned exogenous CPU traces are available in the artifact bundle, but they do not provide physical workload validation.

<!-- TEXT: limitations-and-validation-gaps-04 -->
The original ten-seed study, fresh 20-seed paired replication, ten-seed policy-control comparisons, and same-seed predictor-only ablation were run during manuscript preparation and saved with per-seed metrics, manifests, and aggregate output. Reproduction on an independent machine remains outstanding.

<!-- TEXT: limitations-and-validation-gaps-05 -->
We additionally generated versioned 200-tick exogenous traces for 20 seed labels under normal and migration-stress profiles. A paired sensitivity matrix replays those signals for both policies while changing selected action-effect, intervention-cost, and battery-drain assumptions. This makes the comparison inputs independently inspectable and separates trace variation from policy feedback. It improves reproducibility but does not validate the simulator. Full results are in [[PUBLIC REPOSITORY OR SUPPLEMENT LINK TO BE ADDED]]; commands and hashes are documented in [[SUPPLEMENT: reproducibility protocol; add public URL or DOI]]. Independent execution on a second machine remains outstanding.

<!-- TEXT: limitations-and-validation-gaps-06 -->
Before submission, independently replay the locked protocol on another machine, broaden policy controls across more seeds, and replicate the migration-stress profile across more seeds and workload intensities. The namespace-scoped metrics path has been smoke-tested at idle and at one capped load in local Kind. A workload sweep, measured policy effect, and PDB-protected eviction remain untested. Any expanded cluster evaluation should use a controlled testbed, explicit intervention limits, PDB-aware eviction, latency/SLO outcomes, measured power if energy claims are made, and independent safety review.

<!-- END: block:limitations-and-validation-gaps -->

## Conclusion
<!-- START: block:conclusion -->
<!-- TEXT: conclusion-01 -->
This paper evaluates an LSTM/DQN-style predictive-control prototype in a seeded reactive simulator with a critical-state action mask and paired workload innovations. In a fresh 20-seed paired replication with 200 ticks per run, the full package had lower MAE and RMSE in all pairs and lower mean intervention cost than a moving-average/heuristic baseline. Ten-seed post-hoc controls also favored the full package on MAE, while simpler controls had slightly higher constructed safety scores and no-action had lower cost. In eight saved-trace sensitivity conditions, MAE was lower for the full package in all ten pairs, but stress conditions also produced higher disruption costs for the full package and occasional modeled thermal or battery events. The post-action error pattern differed between the initial study and replication, and migrations remained rare in normal-load runs. These findings are conditional on a hand-specified simulator and do not establish system-level safety or production Kubernetes benefit.

<!-- END: block:conclusion -->

## Acknowledgment
<!-- START: block:acknowledgment -->
<!-- TEXT: acknowledgment-01 -->
OpenAI Codex (GPT-6) assisted in generating portions of the prototype and experiment code accompanying the System and Methods section and in editing the reproducibility and validation-limitations statements. It did not generate study data or experimental results. The authors reviewed the code and manuscript and take responsibility for the final work. Funding and other acknowledgments: to be completed by the authors.

<!-- END: block:acknowledgment -->

## Data and Figure Availability
<!-- START: block:data-and-figure-availability -->
<!-- TEXT: data-and-figure-availability-01 -->
Run-level metrics, paired analyses, saved workload inputs and hashes, sensitivity results, and figure-generation code will be archived at [[PUBLIC REPOSITORY URL OR DOI TO BE ADDED BEFORE SUBMISSION]]. Add the versioned public archive link here before submission.

<!-- TEXT: data-and-figure-availability-02 -->
Raw CODEF data are not redistributed. Keep the CODEF dataset citation in the references. The literature-search protocol and evidence map will be available as supplementary material at [[SUPPLEMENTARY MATERIAL URL OR DOI TO BE ADDED BEFORE SUBMISSION]]; the search is a rapid scoping search, not a systematic review.

<!-- END: block:data-and-figure-availability -->

## Before you return the humanized copy

- Save your edited version as a separate Markdown file.
- Keep the section, block, and text markers unchanged and in order; they let me replace matching prose without disturbing LaTeX tables, figures, equations, or citations.
- Preserve every `{{CITE:...}}`, `{{REF:...}}`, and `[[...]]` token exactly. The local workspace paths have been removed; repository and supplementary-material placeholders need a public URL or DOI before submission.
- Tables, equations, and figure data are deliberately left in the LaTeX source; only figure captions appear here.
