# Manuscript text for humanization

> This is an editing handoff, not the publication copy. The current LaTeX manuscript and bibliography remain canonical until a revised Markdown handoff is returned.
> Rewrite the prose in your own voice. Keep each `<!-- START: ... -->` and `<!-- END: ... -->` marker unchanged and in order. Preserve every `{{CITE:...}}` and `{{REF:...}}` token exactly. Do not rewrite numbers, equations, tables, figure captions, or the AI disclosure unless you are intentionally supplying an author-approved replacement. Do not add workspace directory paths.

## Title
<!-- START: title -->
Self Adaptive Container Resource Scheduler for Kubernetes Edge Nodes
<!-- END: title -->

## Abstract
<!-- START: block:abstract -->
<!-- TEXT: abstract-01 -->
A predictive controller for edge workloads should be evaluated not in isolation but with the interventions that its predictions may lead to, since the controller's actions may influence future observations. We present initial results from a lightweight predictor–controller prototype, implemented and assessed in a seeded reactive simulator. Metrics include prediction error, intervention cost, error stratified by action, and modeled battery and thermal state indicators. In a new 20-seed paired replication with 200 ticks per run, an LSTM/DQN-style configuration yielded mean MAE 7.0608 versus 8.1894 CPU percentage points and RMSE 8.8565 versus 10.1789 against a moving-average/heuristic baseline. MAE was lower in all 20 paired reproductions (two-sided exact sign test $p=0.000002$; paired improvement 1.1286 points, 95% $t$ interval 0.8949--1.3624); mean intervention cost was 5.2 versus 17.0 units. Across eight ten-seed saved-trace sensitivity conditions, MAE was lower in all pairs, with mean improvements of 0.81--4.89 points; high-stress conditions exhibited both higher disruption cost and more modeled battery or thermal events. Exploratory controller parameters traded MAE against the repository-defined safety score, and no-action yielded the lowest intervention cost. Descriptive details of one seven-hour CODEF worker trace are included; it is not utilized for controller evaluation. Their results rely on a hand-written simulator, give no evidence of production benefits, lack multi-node scheduling abilities and make no assertions about system safety.
<!-- END: block:abstract -->

**Keywords:** edge computing, Kubernetes, descheduling, workload prediction, reinforcement learning, safe control, action-aware evaluation, reproducibility


## Introduction
<!-- START: block:introduction -->
<!-- TEXT: introduction-01 -->
The area of research of Kubernetes scheduling is starting from placing new Pods, sizing the cluster capacity, and rescheduling already running workloads. Native kube-scheduler picks a node to place a newly created unscheduled Pod, and the Scheduling Framework provides plugin extension points to modify or score those placement decisions{{CITE:kubernetesScheduler, kubernetesFramework}}. Continuously evicting running Pods is operationally similar to the Kubernetes Descheduler, which has policy plugins to select workloads for eviction with limits on those evictions{{CITE:descheduler}}. And, Pod Disruption Budgets (PDBs) cap the allowed voluntary disruptions via the Eviction API{{CITE:pdb}}. These distinctions matter, because an edge controller that repeatedly observes and takes actions upon running workloads should not be conflated with kube-scheduler replacement.

<!-- TEXT: introduction-02 -->
For a method that actively researches is learning-based scheduling. EdgeTimer uses hierarchical and safe multi-agent deep reinforcement learning with adaptive decision timescales, and benchmarks Kubernetes native scheduling policies against production traces {{CITE:edgetimer}}. EPRS is a reinforcement-learning based scheduler that is evaluated on an edge cluster of Kubernetes using multi-dimensional resource signals as input {{CITE:eprs}}. KMPS combines learning based scheduling and orchestration in a edge-cloud system with Kubernetes and uses real workloads in its evaluation {{CITE:kmps}}. Claims of broad novelty such as "the first safe reinforcement-learning scheduler for Kubernetes edge clusters" is therefore invalid. In the safe reinforcement learning literature, constraints can be handled separately from rewards as in the Constrained Policy Optimization formulation {{CITE:cpo}}.

<!-- TEXT: introduction-03 -->
A recent paper surveys the literature on K8s scheduling from cloud to edge {{CITE:kubernetesSurvey}}. Our search is a structured rapid scoping search, not a systematic review; its protocol and boundaries are documented in the public repository at https://github.com/Sujayz22/SmartEdgeScheduler. Included in the search are K8sSim which contrasts simulator outcomes with real cluster results for Alibaba traces {{CITE:k8ssim}}; Kinitos which evaluates a network-aware scheduler and rescheduler on an ARM64 testbed {{CITE:kinitos}}; and CosmoSpan which evaluates an edge-cloud scheduler/rescheduler in simulation and for one scenario, a real multi-cluster, multi-cloud deployment {{CITE:cosmospan}}. Those works support the observation that broad novelty claims and high simulation-fidelity claims are not appropriate here. The appropriately scoped question is: do forecast errors, rescheduling costs and projected state indicators move jointly as prototype actions change subsequent state, given the prototype's defined model? Research on action-conditioned time series has separated factual forecast accuracy from prediction fidelity and decision utility {{CITE:acttime}}. This paper reports errors following action but does not condition its predictors on actions nor does it estimate counterfactuals.

<!-- TEXT: introduction-04 -->
This study answers five questions. RQ1 is whether the full predictor--controller configuration reduces CPU-load forecasting error compared to a moving-average/heuristic baseline in a new 20-seed paired replication. RQ2 extends the paired analysis to intervention, battery, thermal, and repository-defined safety markers. RQ3 asks whether forecast error differs between normal-periods and post-action periods. RQ4 uses same-seed, exploratory analyses against both threshold-based and no-action policies, to ascertain whether the primary finding depends on the baseline imposed by the original heuristic controller. RQ5 determines whether the paired error contrast survives exogenous-input trace-fixed variations of the action and battery assumptions.

<!-- END: block:introduction -->

## Related Work and Gap Analysis
<!-- START: block:related-work-and-gap-analysis -->
<!-- TEXT: related-work-and-gap-analysis-01 -->
Kubernetes itself provides multiple options for scheduling and descheduling. A utilization measurement based scheduling plugin (e.g. Trimaran) can operate as a placement-time node scoring monitor {{CITE:trimaran}}. A descheduler can be configured with limit-aware eviction policies to perform rebalancing after placement {{CITE:descheduler}}. And, PDBs provide a safety guard for availability during an Eviction API-initiated voluntary disruption {{CITE:pdb}}. Kubernetes does not, in the negative sense, lack load-aware placement, descheduling or related disruption controls. Rather, it lacks a closed loop that systematically evaluates, repeatedly over a period of time, the effectiveness of such placement/descheduling actions relative to new measurements.

<!-- TEXT: related-work-and-gap-analysis-02 -->
Most prior art appears in learning-based edge-scheduling. The safe, multi-agent control and adaptive timescale experience of EdgeTimer with real edge-cluster traces is reported in {{CITE:edgetimer}}. {{CITE:eprs}} reports on a implementation using a Kubernetes Raspberry Pi 5 edge-cluster. {{CITE:kmps}} handles cross-cluster coordination. Kinitos, {{CITE:kinitos}} and CosmoSpan, {{CITE:cosmospan}} each describe testbed-based evaluation of Kubernetes scheduling and rescheduling, using reinforcement learning, and descheduling. All differ in objective from this prototype, yet demonstrate, and in combinations, none of these elements is new.

<!-- TEXT: related-work-and-gap-analysis-03 -->
Our narrow contributions are the post-intervention prediction error, the number of (voluntary) interventions, their cost and the modelled battery/thermal indicators for one small, policy-package, within a simulator. Nor does it attribute lack of these four and one measure to prior work. The measured post-action errors are fact-based and unadjusted for alternatives {{CITE:acttime}}.

<!-- TEXT: related-work-and-gap-analysis-04 -->
**Table (tab:positioning; preserve its data and layout):** Positioning Against Adjacent Systems

<!-- END: block:related-work-and-gap-analysis -->

### Prototype
<!-- START: block:prototype -->
<!-- TEXT: prototype-01 -->
The system takes as input a ten-sample CPU history, and constructs the state $s_t=[u_t,\hat{u}_t,b_t,T_t]$, where $u_t$ is mean simulated Pod CPU utilisation, $\hat{u}_t$ is predicted utilisation, $b_t$ is simulated battery level, and $T_t$ is simulated temperature. The predictor is a single 32-unit LSTM layer, followed by a dense output layer. Inputs are scaled to the range $[0,1]$, and predictions are a blend of model output and moving-average fallback. The LSTM is updated online given a bounded replay buffer and batch of samples; during the first six observations the moving average is used.

<!-- TEXT: prototype-02 -->
The action set $\mathcal{A}=\{IGNORE,RESIZE,MIGRATE\}$. The primary configuration uses a three layer, fully connected Q-network with 24 hidden units per layer, online one-step temporal-difference updates, and starts by invoking a heuristic fallback, then choosing an action using an $\epsilon$-greedy policy. A three-tick cooldown prevents repeat interventions. The comparator uses a moving-average predictor and the original heuristic fallback policy, but with LSTM and DQN learning disabled. Hence the comparator assesses the full configuration vs the baseline as a package, rather than discerning the individual causal contribution of the predictor, policy, or action gate.

<!-- TEXT: prototype-03 -->
Before executing an action, the controller invokes an action-admissibility function. The default thresholds are to trigger a resize if CPU util is 72%, or predicted util is 75%, and to migrate if CPU is 90%, or predicted util is 88%. We have added a hard state/action mask that prevents a resize or a migration if the battery is <20% or the temperature >75$^\circ$C. The mask prevents paying the modeled intervention costs of the controller when those states are reached, but it does not help in recovering from an unsafe state and thus, no safety guarantee at the system level is provided by it. Zero violation ticks in the runs being reported are due to the simulator, not a result of formal verification.

<!-- TEXT: prototype-04 -->
**Figure caption (fig:workflow; preserve the figure itself):** Closed-loop study workflow. A predictor and gated controller operate on simulated edge cases; the actions they take change later simulator observations and the eval logs prediction and control metrics. The output is simulator data and is not a formal safety guarantee.

<!-- TEXT: prototype-05 -->
**Equations (preserve unchanged in the LaTeX source).**

<!-- TEXT: prototype-06 -->
In MAPE-K terms, Monitor obtains the mean CPU use $u_t$ of the selected Pods and the predictor's next-step estimate $\hat{u}_t$, together with battery and temperature values. Analyze computes resize eligibility $R_t$, CPU-critical state $C_t$, and the battery/temperature veto $V_t$ in the equations above. Plan selects a raw action from the heuristic fallback until five DQN updates have occurred, then uses an $\epsilon$-greedy Q policy; the action gate and three-tick cooldown determine the issued action. Execute applies the modeled effect in simulation; in cluster mode, resize remains a log-only operation, while migration requests Pod eviction when cluster actions are enabled. Knowledge is the online LSTM and Q-network parameters, exploration rate, and last-action tick. The Q-network update uses the one-step target $y_t=r_t+\gamma\max_{a'}Q_{\theta_t}(s_{t+1},a')$ and one gradient step to reduce $(Q_{\theta_t}(s_t,a_t)-y_t)^2$. These equations formalize the implemented single-node control loop. The implementation does not rank candidate nodes or perform placement, so a weighted node-scoring equation would describe a different, unevaluated scheduler.

<!-- END: block:prototype -->

### Reactive Simulator and Actions
<!-- START: block:reactive-simulator-and-actions -->
<!-- TEXT: reactive-simulator-and-actions-01 -->
The CPU simulator produces three Pod-level utilization series, starting from a seeded stochastic signal with sinusoidal variation and some load spikes. In reactive mode, resize subtracts 15 CPU percentage points for approximately four ticks and reduces battery by two percentage points. Migration creates a one-tick CPU spike, then subtracts 25 points for approximately six ticks, reduces battery by five points, and raises temperature by five degrees. Battery consumes power proportional to CPU load and replenishes at a slow rate during low utilization; temperature increases with high CPU load and dissipates toward a modeled ambient temperature. Simulator logic, not measurements fine-tuned to an edge device.

<!-- TEXT: reactive-simulator-and-actions-02 -->
The MIGRATE action of the simulator is an abstraction. The counterpart of that action in Kubernetes is Pod eviction via policy/v1 Eviction, followed by possible Pod re-creation by its controller. As such, this is not live state migration. Cluster write is inhibited unless explicitly permitted. The PDB preflight remains read-only and outside action selection. A separate single Kind smoke run submitted a scoped eviction and verified that the API enforced the PDB; this demonstrates integration only, not a scheduler-performance or PDB-aware policy result.

<!-- END: block:reactive-simulator-and-actions -->

### Experimental Protocol
<!-- START: block:experimental-protocol -->
<!-- TEXT: experimental-protocol-01 -->
The above comparison was done with the first ten seed values of 7, 21, 42, 84, 1337, 2027, 4099, 8191, 16381, and 32749. A new 20-seed paired replication run was performed using the following seed labels: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031, 50033, 50037, 50041, 50047, 50051, 50053, 50057, 50059, 50063, 50069. Each replicated run used 200 ticks with zero inter-tick sleep. A few additional post-hoc control comparisons were made using only the first ten seeds of this replication. Runtime latency was not benchmarked. Runs used Node.js v24.14.1 on Windows x64; the TensorFlow.js native Node backend was not available, so the JavaScript backend was used.

<!-- TEXT: experimental-protocol-02 -->
Workload innovations, policy exploration, and predictor replay sampling each draw from independent pseudorandom streams. Pairing of seed values thus gives each variant the same innovation input sequence, but realized comparison inputs for the LSTM variants are coupled to the same replay-sampling inputs. In reactive mode, observed CPU states may diverge between variants as real-time interventions shift the system that is being modeled; pairings thus couple exogenous random inputs but need not enforce identical outcome inputs. The seed set for the replication and the 200-tick horizon were chosen during the preparation of the manuscript and are not prospectively preregistered. The two additional policy control replication sets are exploratory, each uses ten pairs of seed inputs and have no multiplicity adjustment.

<!-- TEXT: experimental-protocol-03 -->
We saved the three pre-action CPU inputs for each tick, seed, and profile exported for simulator-assumption sensitivity. Main and baseline variants replay the same trace while their actions alter future observations. This matrix uses ten shared seeds from each of two profiles (normal and migration-stress) and changes one assumption family at a time to: halve both the effect and duration of actions; increase the modeled action battery-cost and the migration temperature-surcharges by 50%; or double the CPU-driven battery drain. The base setting is here as a replay-check. These hand-perturbations test for model-dependence, not calibration-intervals. Continuous temperature-gain is not varied in this matrix. Commands, inputs, and outputs are available in the public repository: https://github.com/Sujayz22/SmartEdgeScheduler.

<!-- TEXT: experimental-protocol-04 -->
Separately from the simulator comparisons, we ran a single Kubernetes integration smoke test in a four-node Kind cluster (one control-plane and three worker containers) on one Windows/WSL2 laptop. A three-replica CPU-burn Deployment was spread across the workers, with each container requesting 100m CPU and limited to one CPU. A Pod Disruption Budget required at least two replicas to remain available. Metrics Server supplied Pod CPU readings through the Kubernetes Metrics API. The controller was scoped to this test Deployment and run for one tick with the heuristic fallback and cluster actions enabled; battery and temperature remained modeled. A Redis client and server were placed on separate workers. We measured short Redis latency windows before and during a 30ms egress delay injected with Linux tc netem on the client worker, then removed the delay.

<!-- END: block:experimental-protocol -->

### Outcomes and Analysis
<!-- START: block:outcomes-and-analysis -->
<!-- TEXT: outcomes-and-analysis-01 -->
Primary forecast outcomes are mean absolute error (MAE) and root mean squared error (RMSE), in CPU percentage points:

<!-- TEXT: outcomes-and-analysis-02 -->
**Equations (preserve unchanged in the LaTeX source).**

<!-- TEXT: outcomes-and-analysis-03 -->
Intervention cost, disruption cost, number of false interventions, the repository defined safety score, battery-critical ticks, battery-depletion ticks and thermal-violation ticks are considered secondary outcomes. Costs are incurred as one unit per resize and three per migration for intervention, and one and five units, respectively for disruption. The safety score is calculated as $100-100P/N$, with $P$ being twice the battery-critical count, plus ten times battery-depletion ticks, three times thermal-violation ticks, plus false interventions, and $N$ being run length. This is a constructed metric; it is not a probability of safe operation.

<!-- TEXT: outcomes-and-analysis-04 -->
In action-aware analysis observations are split into 'normal' and the three ticks following the latest intervention. Error is measured on realized post-action observations, not counterfactual outcomes. The seed is the unit of analysis. Our primary contrast is the paired run-level MAE difference; the paired-$t$ 95% CI and two-sided exact sign test is reported. The CI can be recomputed using the scripts and data in the public repository: https://github.com/Sujayz22/SmartEdgeScheduler. We did not prospectively register the hypothesis or seed set. MAE is the primary outcome; RMSE and control outcomes are secondary/descriptive.

<!-- END: block:outcomes-and-analysis -->

### Independent 20-Seed Replication
<!-- START: block:independent-20-seed-replication -->
<!-- TEXT: independent-20-seed-replication-01 -->
On fresh seed sets, the full configuration had a mean MAE of 7.0608 (between-seed SD 0.6290) vs 8.1894 (SD 0.5394) for the heuristic/moving-average baseline; an absolute improvement of 1.1286 CPU percentage points (13.8%). MAE was reduced in all 20 paired runs (two-sided exact sign-test $p=0.000002$); the mean improvement was 1.1286 points (95% paired-$t$ confidence interval: 0.8949--1.3624). Mean RMSE was 8.8565 (SD 0.7356) vs 10.1789 (SD 0.6503); also reduced in all 20 pairs.

<!-- TEXT: independent-20-seed-replication-02 -->
The full configuration required 5.2 intervention-cost units per run on average, compared to 17.0 for the baseline. Its mean disruption cost was 5.4, versus 17.1. Its repository-defined safety score was 99.30, compared with 96.75, and it performed 1.4 false interventions per run on average, vs 6.5. Neither configuration recorded any battery-critical, battery-depletion, or thermal-violation ticks. These results are simulator-dependent and should not be interpreted as guarantees of safety. Table~{{REF:tab:results}} summarizes these replications.

<!-- TEXT: independent-20-seed-replication-03 -->
**Table (tab:results; preserve its data and layout):** Independent Reactive-Simulator Replication Across Twenty Seed-Labelled Runs

<!-- END: block:independent-20-seed-replication -->

### Post-Action Error
<!-- START: block:post-action-error -->
<!-- TEXT: post-action-error-01 -->
In the fresh-seed replication mean per-run normal-period MAE was 6.9241 for the full configuration and 7.9258 for the baseline. In the three-tick post-action window, mean per-run MAE was 8.8229 and 8.9740; the pooled buckets contained 300 and 1,014 observations. Differences in the action window across the original and replication protocols depend on policy and seed set; they are descriptive rather than a causal estimate of intervention effect. Only two and one migrations happened in the replication, so error specific to those migrations is too sparsely sampled to be useful.

<!-- END: block:post-action-error -->

### Exploratory Policy Controls
<!-- START: block:exploratory-policy-controls -->
<!-- TEXT: exploratory-policy-controls-01 -->
On the first ten seeds of the replication, the full configuration improved over both of the additional controls in all paired runs of MAE. Against the threshold-based hpalike policy, the full configuration produced an MAE of 7.1514 to 8.1254 (paired improvement of 0.9740 points, 95% CI 0.6023--1.3458; exact sign-test $p=0.001953$). Against noaction, the full configuration produced an MAE of 7.1514 to 8.2917 (improvement of 1.1404, 95% CI 0.8475--1.4332; $p=0.001953$). These are post-hoc robustness checks on a common ten-seed subset, and not independent confirmatory tests.

<!-- TEXT: exploratory-policy-controls-02 -->
The mean intervention cost for the threshold policy was 12.7 units per run, as opposed to 5.5 for the full configuration; for no-action it was 0.6 versus 5.5. Both controls had a mean repository-defined safety score of 100, as opposed to 99.2 for the full configuration, because the full policy had more (false) interventions. Hence the MAE advantage did not prevail on all operational metrics. The controls employ a moving-average predictor and distinct action rules, so the comparisons are not an isolation of a single algorithmic element.

<!-- TEXT: exploratory-policy-controls-03 -->
**Table (tab:controls; preserve its data and layout):** Exploratory Policy Controls on Ten Shared Seeds

<!-- END: block:exploratory-policy-controls -->

### Paired Predictor-Only Ablation
<!-- START: block:paired-predictor-only-ablation -->
<!-- TEXT: paired-predictor-only-ablation-01 -->
The mean intervention cost for the threshold policy was 12.7 units per run, as opposed to 5.5 for the full configuration; for no-action it was 0.6 versus 5.5. Both controls had a mean repository-defined safety score of 100, as opposed to 99.2 for the full configuration, because the full policy had more (false) interventions. Hence the MAE advantage did not prevail on all operational metrics. The controls employ a moving-average predictor and distinct action rules, so the comparisons are not an isolation of a single algorithmic element.

<!-- TEXT: paired-predictor-only-ablation-02 -->
**Table (tab:ablation; preserve its data and layout):** Paired Full-Controller and Predictor-Only Ablation

<!-- END: block:paired-predictor-only-ablation -->

### Migration-Stress Profile
<!-- START: block:migration-stress-profile -->
<!-- TEXT: migration-stress-profile-01 -->
To generate a higher volume of simulated MIGRATE operations, we executed an additional exploratory five-seed, 200-tick reactive profile of the workload featuring recurring high-load intervals. As this is purely a description of stress, it is not pooled into the normal-load primary comparison. Over the five seeds, the full configuration simulator generated 46 MIGRATE simulated actions, to 18 in the baseline; disruption cost averaged 54.8 for the full configuration, and 41.2 for the baseline. MAE and RMSE scores were uniformly lower across the five seeds, but the sign-test exact two-sided p-value for MAE is $p=0.0625$, and the small exploratory sample does not support a confirmatory conclusion. This profile also crossed into battery-critical territory; the full configuration had 57 such ticks, the baseline 150. The full configuration minimum battery was 14.4%, baseline was 13.7%. There were no depletion or thermal-violation ticks. The action mask prevents further resize/migration after crossing the battery threshold, but it cannot stop the simulator's battery drain driven by the load model, nor does it guarantee recovery.
<!-- TEXT: migration-stress-profile-02 -->
**Table (tab:stress; preserve its data and layout):** Exploratory Reactive Migration-Stress Results (Five Seeds, 200 Ticks Each)

<!-- END: block:migration-stress-profile -->

### Sensitivity to Simulator Assumptions
<!-- START: block:sensitivity-to-simulator-assumptions -->
<!-- TEXT: sensitivity-to-simulator-assumptions-01 -->
When provided the same exogenous input replay, the full configuration exhibited lower MAE for each of the ten paired seeds in all cases of assumption/profile combination tested. Mean paired MAE gains were between 0.8107 and 4.8863 CPU percentage points; the signed test for each row above was $p=0.001953$ prior to any cross-row multiplicity correction. Halving the action effect and duration still produced improvement. Altering action costs did not change realized action costs under the normal-profile assumption (an unchanged realized action policy meant unchanged realized action costs), but did change both the intervention-cost accounting and the battery/thermal violation accounting. Table~{{REF:tab:sensitivity}} presents the paired error contrast alongside some of the modeled outcome differences.

<!-- TEXT: sensitivity-to-simulator-assumptions-02 -->
Results under migration-stress indicate the learned configuration incurs tradeoffs. Its mean disruption cost exceeded the baseline's in all four conditions; under weak action effects it accumulated 0.9 thermal-violation ticks per run in expectation, and with double the battery drain it incurred zero battery-depletion ticks per run while the baseline incurred 1.4. Battery-critical ticks remained common across several stress regimes for both policies, and these results hinge on the particular synthetic profiles and assumed action response used here.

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
In order to characterize an external workload trace in a way that does not re-interpret temporally correlated time points as independent runs of the trace, we repurposed the raw CPU and memory exports from the detailed Experiment 3 worker of CODEF {{CITE:codefDataset}}. We imported the timestamp-aligned exports for seven back-to-back one-hour periods as one series at the worker-level for a total of 5,040 unique samples at primarily five second intervals (one ten-second gap). CPU utilization was calculated as $100\% - Idle$, and memory utilization as $Used/Total$. CPU utilization had mean/median/95th percentile/max of 30.97%/13.90%/92.05%/99.95%, and 14.48% of samples had CPU utilization at or above 80%; memory utilization had mean/95th percentile/max of 38.00%/39.11%/41.47%, and had no samples at or above 70%. This single-trace worker-level measurement from a controlled experiment provides a feel for high CPU variation with lower, relatively more static memory usage; however, the data lacks worker identification or core capacity information and so, is not analyzed for placement/migration/scheduler benefit and is not combined with the simulator's seed level results.

<!-- END: block:codef-worker-trace-characterization -->

### Cluster Integration Smoke Test
<!-- START: block:cluster-integration-smoke-test -->
<!-- TEXT: cluster-integration-smoke-test-01 -->
In this single local integration run, the three CPU-load Pods were assigned one per worker and each reached approximately 1000m CPU. The controller read a mean of 99.93 CPU percentage points across the selected Pods and chose MIGRATE under the fallback policy. The Kubernetes Eviction API accepted one eviction; two subsequent requests were rejected with HTTP 429 because the PDB required two healthy replicas. The Deployment recreated the evicted Pod on its original worker and returned to three Ready replicas; the PDB again reported one disruption allowed. A separate Redis client/server probe reported an average latency of 0.21ms across 98 samples before shaping and 30.40ms across 25 samples during the 30ms tc delay. These measurements verify a bounded telemetry, eviction, PDB, rescheduling, and network-emulation path only. All Kind nodes shared one laptop, battery and temperature were modeled, the controller did not use network latency in its policy, and no comparison with the default scheduler or service-SLO evaluation was performed.

<!-- END: block:cluster-integration-smoke-test -->

## Discussion
<!-- START: block:discussion -->
<!-- TEXT: discussion-01 -->
Fresh 20-seed paired replications show that, in this simulator, the full package can deliver both lower forecast error and lower intervention cost on the full package than the heuristic/moving-average baseline. On the shared ten-seed control subset, full package also exhibits lower MAE than both threshold-based and no-action controls; however, the control strategies construct a marginally higher safety score and no-action realizes the lowest intervention cost. The paired, original-ten-seed, predictor-only ablation favors the full package in nine seed pairs, although still failing to isolate component effects. In the five-seed stress profile the full configuration realizes fewer battery-critical ticks but pays a higher disruption cost and results in a larger number of simulated migrations. Results vary by metric and workload; no single constructed metric should substitute separate reporting.

<!-- TEXT: discussion-02 -->
Comparisons of full vs baseline are comparisons of packages. Comparisons of full vs predictor-only ablation in paired replications on fixed seeds are comparisons of package DQN/LSTM versus the predictor in that configuration (and fixed seed) operating under the heuristic policy; they do not isolate the contribution of the action mask nor demonstrate value outside this simulator.

<!-- TEXT: discussion-03 -->
While the difference in forecast error in fresh seed replications was favorable to the full configuration in both normal and post-action windows, the latter set includes different numbers and kinds of actions, and the result was not observed in the initial replications on ten seeds. Forecasting, faithful execution and sound decisions are distinct, as reflected here {{CITE:acttime}}. We do not train a predictor conditioned on recent actions, nor do we test different actions given the same initial state. Nor are the benefits of different actions quantified. Therefore action-aware refers to evaluation, not to architecture.

<!-- TEXT: discussion-04 -->
The evaluation contribution has support in the literature only at a narrow and preliminary level. Simulator-based comparisons are rightly placed alongside results from real clusters where possible (K8sSim), and edge scheduling and rescheduling oriented research (Kinitos and CosmoSpan) incorporates real testbed measurements {{CITE:k8ssim, kinitos, cosmospan}}. We neither calibrate our simulator nor operate our policy on a physical edge cluster. A four-node local Kind smoke test now confirms Kubernetes Metrics API ingestion, one fallback-triggered eviction, PDB rejection of excess evictions, replica recovery, and tc-based network-delay emulation. It is a single integration check, not a policy-benefit evaluation. A task-aligned search and review of the literature remain.

<!-- END: block:discussion -->

## Limitations and Validation Gaps
<!-- START: block:limitations-and-validation-gaps -->
<!-- TEXT: limitations-and-validation-gaps-01 -->
Simulation of policy outcomes relies on a hand-crafted simulator with three synthetic Pods and simulated effects on CPU, battery and temperature. We introduce a descriptive CODEF worker-level time series, though it does not have verified worker identity, CPU core capacity, and is not used for policy evaluation. We collected no service latency or throughput, SLO, heterogeneous-placement, or power outcomes for the controller; the separate Redis probe checks network-delay emulation only. Resize is simulated, and the Kubernetes implementation's eviction operation is not live migration. The paper thus cannot demonstrate operational utility on a real cluster.

<!-- TEXT: limitations-and-validation-gaps-02 -->
The revised action mask prohibits resize and migration when battery is below 20.

<!-- TEXT: limitations-and-validation-gaps-03 -->
The primary comparison, bundling predictor, policy and action gate, cannot credit or blame any of its components for the full-package contrast. The predictor-only ablation with same-seed contrast does compare the learned control package, yet still does not isolate the action mask and lacks external validity. Workload innovations are paired by seed, but reactive policies have different realized traces as a result of feedback. The 20-seed replication improves precision, though it was selected during manuscript development and not prospectively preregistered. The threshold and no-action controls share only ten seeds and are post-hoc without multiplicity correction. Normal-load replication has two versus one migration; the stress protocol, with its five seeds, has more migration events but is exploratory and its results condition on the hand-written stress shape. Versioned exogenous CPU traces are included in the artifact bundle, though they do not provide physical validation.

<!-- TEXT: limitations-and-validation-gaps-04 -->
Running the original ten-seed study, the new 20-seed paired replication, the ten-seed policy-control comparisons, and the same-seed predictor-only ablation during manuscript development and storing per-seed metrics, manifests and aggregates facilitated review, though not validated by machine reproduction which remains outstanding. A second machine execution pending.

<!-- TEXT: limitations-and-validation-gaps-05 -->
We generated versioned 200-tick exogenous traces for 20 seed labels under normal and migration-stress profiles. A paired sensitivity matrix replays these signals for both policies while varying selected assumptions about action effect, intervention cost, and battery drain. This separates trace variation from policy feedback and makes the comparison inputs independently inspectable. It improves reproducibility but does not validate the simulator. Results, commands, and hashes are available in the public repository: https://github.com/Sujayz22/SmartEdgeScheduler.

<!-- TEXT: limitations-and-validation-gaps-06 -->
Prior to submission, independently replay the locked protocol on a separate machine, widen policy bounds to more seeds, and extend the migration-stress profile to more seeds and higher load levels. The namespace-scoped metrics path, a successful eviction, PDB rejection of excess requests, and replica recovery were smoke-tested in a four-node Kind cluster whose containers shared one laptop. This does not measure a policy benefit, production placement, service SLO, heterogeneous hardware, or physical battery/temperature. Any expanded cluster evaluation should use a controlled testbed, matched policy baselines, latency/SLO outcomes, measured power if energy claims are made, and independent safety review.

<!-- END: block:limitations-and-validation-gaps -->

## Conclusion
<!-- START: block:conclusion -->
<!-- TEXT: conclusion-01 -->
This study assesses an LSTM/DQN-style predictive-control prototype against a seeded reactive simulator, with a critical-state action mask and paired workload innovations. In a new 20-seed paired replication (200 ticks per run), the full package showed lower MAE and RMSE in all pairs, and a lower mean intervention cost compared to a moving-average/heuristic baseline. In ten-seed post-hoc controls, the full package also predominated on MAE, though the constructed safety score was slightly higher for simpler controls, and cost was lower for no-action. In eight saved-trace sensitivity conditions, the full package showed lower MAE in all ten pairs, but the stress conditions incurred relatively higher disruption cost for the full package, and occasionally generated modeled thermal or battery events. The post-action error pattern diverged between the original study and the replication, while migration remained uncommon in normal-load runs. Results are conditional on a hand-specified simulator, and do not demonstrate system-level safety or production Kubernetes benefit.
<!-- END: block:conclusion -->

## Acknowledgment
<!-- START: block:acknowledgment -->
<!-- TEXT: acknowledgment-01 -->
Some parts of the prototype and the code used in the experiments with System and Methods section were produced with the help of OpenAI Codex (GPT-6), and the statements of reproducibility and validation-limitations were edited with the help of OpenAI Codex. It did not generate any study data or any of the experimental results. The authors have reviewed the code and manuscript and take responsibility for the work.

<!-- END: block:acknowledgment -->

## Data and Figure Availability
<!-- START: block:data-and-figure-availability -->
<!-- TEXT: data-and-figure-availability-01 -->
Run-level metrics, paired analyses, saved workload inputs and hashes, sensitivity results, and figure-generation code are available in the public repository: https://github.com/Sujayz22/SmartEdgeScheduler.

<!-- TEXT: data-and-figure-availability-02 -->
Raw CODEF data are not redistributed. The CODEF dataset is cited in the references. The literature-search protocol and evidence map are available in the public repository: https://github.com/Sujayz22/SmartEdgeScheduler. The search is a rapid scoping search, not a systematic review.

<!-- END: block:data-and-figure-availability -->

## Before you return the humanized copy

- Save your edited version as a separate Markdown file.
- Keep the section, block, and text markers unchanged and in order; they let me replace matching prose without disturbing LaTeX tables, figures, equations, or citations.
- Preserve every `{{CITE:...}}` and `{{REF:...}}` token exactly. Public repository links have been added to the text.
- Tables, equations, and figure data are deliberately left in the LaTeX source; only figure captions appear here.
