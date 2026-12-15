# Research Track: Destination-Node Scheduling for SmartEdgeScheduler

**Status:** separate research/design artifact with a working single-move prototype. It remains separate from the current manuscript. Do not merge its algorithm or claims into the paper until repeated implementation and evaluation produce evidence. No paper or PDF was generated for this track.

**Next validation plan:** [TITLE_VALIDATION_PROTOCOL.md](TITLE_VALIDATION_PROTOCOL.md) defines the controller-selected destination, real CPU/memory resize, testbed levels, baselines, metrics, and evidence required to support a title close to the project's scheduler claim.

**Prototype progress:** `placement-prototype/` now includes a node-scoring planner, an HTTP extender, a durable `PlacementIntent` CRD, and a standalone Metrics API-backed controller that selects a destination before evicting one ReplicaSet-owned Pod. Two one-Pod moves completed in a four-node Kind cluster. The corrected repeat used cluster-wide Pod request accounting, moved a saturated Pod from the 24 ms synthetic-RTT worker to the controller-selected 8 ms synthetic-RTT worker, waited through source termination, and reached 3/3 Ready replicas with the PDB satisfied. This is a mechanics demonstration, not evidence of latency benefit or scheduler superiority. The move trigger used observed CPU above a fixed threshold; the moving-average forecast had only one sample, so this does not validate predictive control. It does not connect the existing trained LSTM/DQN loop or measure battery. See the [initial-placement check](reproduction/placement-prototype-kind-2026-12-08/README.md) and [rescheduling runs](reproduction/placement-prototype-kind-2026-12-08/adaptive-reschedule-2026-12-08/README.md).

## 1. Why this track is needed

The project title promises scheduling, but the current Kubernetes path does not choose a destination. `controller.js` observes CPU for Pods selected by a namespace and label selector, selects `IGNORE`, `RESIZE`, or `MIGRATE`, and passes selected Pods to `actions.js`. `MIGRATE` submits Pod eviction. The workload controller recreates the Pod and Kubernetes chooses the replacement's node. `resizePod` is log-only. The current four-node Kind run validated this integration path and PDB enforcement; it did not validate destination selection or compare placement quality.

This is therefore a genuine design and implementation gap. A destination-aware version needs an explicit placement decision, a mechanism that makes Kubernetes honor it, and an evaluation against Kubernetes' own placement policy. The gap alone is not a novelty claim: network-aware and edge-aware scheduling/rescheduling have been studied, including implementations with physical Kubernetes testbeds.

## 2. Research question and bounded claim

**Research question:** Under the same Pod requests, hard scheduling constraints, workload replay, and telemetry, does a forecast-aware, latency-sensitive placement policy improve end-to-end service outcomes over the default kube-scheduler and a simple static placement policy, while keeping disruption and resource-imbalance costs within declared limits?

The study should initially claim only a measured result for its named workload, cluster, policy, and operating range. It should not claim general scheduler superiority, energy savings, or safe migration without corresponding tests and measurements. A rapid literature scan found established Kubernetes scoring plugins and several edge scheduling approaches; novelty is open and requires a documented, independently screened search before a definitive claim.

## 3. What counts as choosing a destination

For a newly created Pod, the system must rank feasible nodes and have the Kubernetes scheduling path bind the Pod to the selected destination. For an already-running Pod, eviction alone is insufficient: its replacement can return to its old node. A rescheduling policy must couple the move decision to a destination intent that the scheduler actually applies, then verify the bound node and report failed or infeasible moves.

Kubernetes separates hard node filtering from scoring. The native scheduler filters infeasible nodes, scores remaining nodes through plugins, combines weighted scores, and selects a node. Its Scheduling Framework exposes `Filter`, `Score`, `NormalizeScore`, and other extension points. This suggests a safer research path than writing a parallel scheduler that reimplements Kubernetes constraints.

## 4. Recommended architecture to investigate

### Target architecture: controller-owned target, scheduler-enforced placement

Prototype a custom Kubernetes scheduler profile/plugin in Go that runs in the kube-scheduler process. Preserve the default filter and bind behavior; add SmartEdge scoring after feasible nodes have been identified. The JavaScript controller can remain responsible for predictions, telemetry aggregation, and deciding whether a reschedule is warranted, but the placement choice must be passed to and enforced by the scheduling path.

Two implementation variants need a small proof-of-concept before choosing:

1. **Plugin-owned decision:** the plugin reads fresh, versioned node/workload telemetry and computes candidate scores during `Score`. This makes the scoring decision and binding part of one scheduling cycle and avoids stale external target-node instructions. The controller can still provide forecasts and policy state through a well-defined telemetry API or Kubernetes resource.
2. **Controller-owned intent:** the controller selects a target and writes a durable placement intent consumed by the plugin for the replacement Pod. This better matches the requirement that the controller itself chooses the destination, but needs a safe intent lifecycle, owner/workload mapping, stale-intent handling, and proof that the plugin will honor the requested node only when all hard constraints still pass.

Because this research track explicitly requires the controller to choose the destination, variant 2 is the target design. Represent the decision as a short-lived placement-intent custom resource keyed by workload owner UID and replacement generation; include source Pod UID/node, chosen target, score components, decision time, expiry, and state. The scheduler extension should preserve default hard filters and admit only the intended node while that intent is valid. If the target has become infeasible, keep the Pod pending, report the violated constraint to the controller, and let the controller replan or expire the intent; do not silently place it elsewhere and call that the controller's choice. Scope the intent to one replacement to avoid pinning all future replicas. Test API outages and stale intents explicitly. Do not use `spec.nodeName` as a shortcut for evaluation: it bypasses the normal scheduler path and makes default-scheduler comparisons invalid.

### Two implementation routes

| Route | Fit for this repository | Main tradeoff | Recommended role |
|---|---|---|---|
| Kubernetes Scheduler Framework plugin, compiled into a custom kube-scheduler | Strongest native integration; preserves the regular scheduling cycle and is the long-term implementation to target. | Requires a Go scheduler binary built against a matching Kubernetes release and a controller/plugin API for durable placement intent. | Target implementation for the full system evaluation. |
| HTTP scheduler extender with a JavaScript service | Lower-cost proof of concept for the existing JavaScript controller; Kubernetes scheduler configuration still documents extenders with filter/prioritize calls. | Out-of-process HTTP calls add latency and operational failure modes; it is an older extension route and the result must be benchmarked. | Fastest way to test controller-selected destination intent end-to-end in Kind, then decide whether to port. |

Both routes require a separately configured scheduler profile/process for Pods that set `schedulerName` to the SmartEdge scheduler. The default scheduler will continue handling ordinary Pods. For the extender prototype, the default scheduler first filters nodes using its built-in constraints, then the extender can retain only the controller-selected target among those feasible candidates. Configure the extender to fail closed for a live placement intent; if the target is no longer feasible or the intent service is down, surface an explicit scheduling failure and let the controller replan. Do not allow an extender outage to silently fall back to an arbitrary target while reporting success.

For rescheduling, store intent durably by workload-owner UID and replacement sequence before eviction. The replacement Pod can be recognized through its owner references; the extender/plugin reads the intent, verifies it is current, and filters to that destination. Upon a successful bind, record actual node and consume the one-shot intent. On timeout or infeasibility, the controller must choose a new destination or cancel the move. This needs integration tests for deployment/replicaset ownership, concurrent replicas, rolling updates, and retries before use beyond a controlled experiment.

The out-of-tree `kubernetes-sigs/scheduler-plugins` project already ships Trimaran load-aware and Network-Aware Scheduling plugins. These are useful implementation references and candidate comparators. Before implementing a custom score, reproduce one of these baselines and document what the controller's predictive/hysteretic move policy adds. Edge-specific scoring or network-awareness by itself is not a novelty claim.

### Rescheduling an existing workload

Treat rescheduling as two linked decisions: (a) whether moving this Pod is worth the disruption and (b) where its replacement should go. Before voluntary eviction, check that the Pod is controller-managed, respect the Eviction API and PDB, account for storage/affinity/locality constraints, and ensure the destination remains feasible at scheduling time. A PDB protects availability; it does not guarantee a destination or successful replacement. The controller must track intent through eviction, replacement creation, binding, readiness, and rollback/timeout.

## 5. Candidate mathematical model

### 5.1 Feasible candidates

For Pod \(p\) and node \(n\), compute a hard feasible set

\[
\mathcal{F}(p,t)=\{n\mid \text{Ready}(n)\land\text{schedulable}(n)\land
\text{requestsFit}(p,n,t)\land\text{affinity/toleration/topology/volume constraints hold}\}.
\]

Only nodes in \(\mathcal{F}\) are scored. Unknown or stale required telemetry must not be treated as a favorable score; either fall back to the default policy for that cycle or mark the node infeasible according to a declared freshness rule.

### 5.2 Normalize signals

Let \(U^c_{n,p}\) and \(U^m_{n,p}\) be projected post-placement CPU and memory utilization using current use plus forecast demand, with denominators based on allocatable capacity. Let \(L_{n,p}\) be a measured or validated predicted end-to-end latency for the service's client/dependency path. Let \(E_{n,p}\in[0,1]\) be a normalized energy/power suitability signal only if power is measured and relevant to the stated objective. Let \(I_{n,p}\in[0,1]\) quantify interference/topology penalties. Map each objective to \([0,1]\), with 1 always meaning better:

\[
q_c=1-\min(1,U^c_{n,p}),\quad q_m=1-\min(1,U^m_{n,p}),\quad
q_\ell=\max(0,1-L_{n,p}/L_{\mathrm{SLO}}),\quad q_i=1-I_{n,p}.
\]

If latency predictions are unavailable or invalid, omit latency as an input for that decision and record the fallback; do not call synthetic `tc` delay a service latency measurement. Treat battery and temperature safety limits as hard feasibility constraints when hardware measurements exist, rather than allowing a high CPU score to compensate for an unsafe node.

### 5.3 Placement score

An initial interpretable score is

\[
S(p,n,t)=w_cq_c+w_mq_m+w_\ell q_\ell+w_eE_{n,p}+w_iq_i,
\quad w_j\ge0,\quad \sum_jw_j=1,
\]

and the plugin ranks nodes by \(S\), with deterministic tie-breaking. The comparison should include the default scheduler profile, a simple greedy policy (for example least projected CPU with the same hard constraints), and ablations of forecast and latency signals. Weights and thresholds must be fixed before test runs or tuned on a separate training workload set.

### 5.4 Whether to move a running Pod

For a running Pod on node \(n_0\), compare the best feasible destination to staying put:

\[
\Delta(p,n^*,n_0,t)=S(p,n^*,t)-S(p,n_0,t)-C_{\mathrm{evict}}(p)-C_{\mathrm{startup}}(p)-C_{\mathrm{data}}(p,n^*,n_0).
\]

Move only if \(n^*\in\mathcal{F}(p,t)\), \(\Delta>\delta\) for \(K\) consecutive observations, a cooldown has expired, and eviction constraints permit the action. This margin and persistence rule makes the cost of disruption explicit and reduces ping-pong. A move can still fail after planning; record planned target, actual bound node, recovery time, and failure reason.

### 5.5 Adaptive overload threshold and MAPE-K mapping

An optional adaptive overload threshold can track an EMA of baseline utilization \(\mu_t\) and variability \(\sigma_t\):

\[
\mu_t=\alpha u_t+(1-\alpha)\mu_{t-1},\quad
v_t=\alpha(u_t-\mu_t)^2+(1-\alpha)v_{t-1},\quad
\theta_t=\operatorname{clip}(\mu_t+k\sqrt{v_t},\theta_{\min},\theta_{\max}).
\]

This is a candidate, not an established choice. Define how \(u_t\) is aggregated across nodes and workload classes, prevent the overload episode itself from moving the baseline upward, and compare against a fixed threshold. Otherwise the adaptive threshold can normalize persistent overload as normal.

| MAPE-K phase | Placement-track operation | Evidence to log |
|---|---|---|
| Monitor | Collect node allocatable/requested/used CPU and memory, workload forecasts, client/dependency RTT, node readiness, telemetry age, and measured power/thermal state when available. | Timestamped raw observations and missing/stale flags |
| Analyze | Detect sustained projected overload or SLO risk; evaluate hard feasibility and the stay-versus-move margin. | Trigger reason, thresholds, candidate set, excluded-node reasons |
| Plan | Rank feasible nodes; apply persistence, hysteresis, cooldown, disruption cost, and deterministic tie-breaking. | All component scores, weights, selected target, decision margin |
| Execute | Submit through the Kubernetes scheduling path; for existing Pods, perform guarded eviction only after durable intent is available to the scheduling plugin. | Eviction response, scheduled node, startup/readiness time, rollback/failure |
| Knowledge | Maintain forecasts, validated score weights, baseline thresholds, last-move time, workload/SLO metadata, and learned calibration state. | Versioned configuration/model identifiers and state snapshots |

## 6. Baselines and experimental design

Use at least these three policies on matched workload replays:

1. **Default kube-scheduler:** unmodified scheduling profile, same requests, labels, affinities, topology constraints, and resource limits.
2. **Static greedy edge policy:** a transparent policy using the same feasible set and fixed threshold, such as least projected CPU utilization; publish its exact formula.
3. **SmartEdge policy:** forecast-aware scoring with the adaptive decision and move-cost rules above.

Add ablations that remove forecasting, network latency, and rescheduling hysteresis one at a time. For an eviction-based rescheduling experiment, include an established descheduler-style baseline because ordinary kube-scheduler does not periodically rebalance already-running Pods. Report initial placement and rescheduling results separately.

Use repeated runs/seeds and multiple load levels, including bursts and changing client-to-edge latency. Freeze the policies before held-out runs. Collect per-Pod scheduling latency, placement rank/score, end-to-end latency percentiles, SLO violation rate and duration, CPU/memory saturation and overload duration by node, evictions, rejected evictions, rescheduling/recovery time, failed placement intents, and measured power if making energy claims. Define the primary metric and statistical unit before looking at results.

## 7. Validation path for this laptop-scale testbed

The four-node Kind tests established cluster connectivity, CPU Metrics API ingestion, eviction/PDB behavior, a `tc netem` network-delay path, and one destination-intent reschedule. The cluster remains available for additional controlled runs. Kind containers can validate scheduler mechanics, feasibility filters, intent propagation, and repeatability. They do not constitute physically heterogeneous edge hardware; CPU quotas and injected delay emulate constraints but do not model real device performance or radio behavior. The RTT values used for the observed move were manually supplied annotations, not measured service-path latency.

Stage the work so failures are diagnosable:

1. Repeat matched placements across load levels and multiple seeds; verify infeasible targets fail closed and quantify extender/scheduler overhead.
2. Replace manually supplied RTT annotations with timestamped, measured client-to-node or service-path latency observations and reject stale data.
3. Connect the existing CPU predictor to projected node demand; add one signal at a time and test missing-telemetry fallback.
4. Port to a version-matched Scheduling Framework plugin if extender scheduling overhead/reliability is inadequate for the intended claim.
5. Extend rescheduling with persistence across multiple observations, cooldown, explicit failed-target replanning/rollback, and rollout/concurrency coverage; the first one-shot intent and PDB path now has a mechanics check.
6. Run matched baselines and workloads with raw telemetry archived; then consider a larger physical testbed for edge claims.

## 8. Open questions before implementation

- Is the primary target initial Pod placement, rescheduling existing Pods, or both? They require separate mechanisms and baselines. The current prototype exercises both, but only at mechanics level.
- Which service latency does a node score optimize: client-to-Pod, dependency path, tail latency, or a declared application SLO?
- Where will trustworthy node battery/power and thermal measurements come from? Until then, omit energy optimization claims.
- The target track is controller-selected destination plus intent enforcement; a future in-process Scheduling Framework plugin remains the stronger integration route to compare with this extender prototype.
- What workload and latency objective will be held out for tuning and evaluation?
- Does the target venue require a Go scheduler plugin implementation, or is a simulation-backed framework integration sufficient for the intended claim?

## 9. Literature and technical starting points

This is a rapid technical orientation, not a systematic review or novelty assessment. Several cited systems already address edge-aware scheduling, resource scoring, network latency, or rescheduling. The official out-of-tree scheduler-plugins project already includes load-aware and network-aware plugins. Kinitos reports a real ARM64 testbed and improvement over the default scheduler for its evaluated mobile-node application; CosmoSpan reports a physical multi-cluster scenario. A credible contribution will need to distinguish its workload, decision policy, implementation, and measured outcome from these systems. Establishing novelty requires a database-backed search, deduplication, inclusion criteria, and independent screening.

- Kubernetes, [Scheduling Framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) — Filter and Score extension points.
- Kubernetes, [Scheduler Configuration](https://kubernetes.io/docs/reference/scheduling/config/) — plugin configuration and weighted score aggregation.
- Kubernetes, [Resource Bin Packing](https://kubernetes.io/docs/concepts/scheduling-eviction/resource-bin-packing/) — configurable resource scoring in `NodeResourcesFit`.
- Kubernetes SIGs, [Descheduler](https://github.com/kubernetes-sigs/descheduler) — post-placement eviction policies and safeguards; relevant baseline for rescheduling.
- Kubernetes SIGs, [Scheduler Plugins](https://scheduler-plugins.sigs.k8s.io/) — out-of-tree plugins including Trimaran load-aware and Network-Aware Scheduling; check the compatibility matrix and select the tag matching the cluster version.
- Kubernetes, [Scheduler Configuration API: Extender](https://kubernetes.io/docs/reference/config-api/kube-scheduler-config.v1/) — current configuration reference for extender filter/prioritize endpoints; compare this HTTP extension route against the in-process framework plugin.
- [Cost-aware Scheduling in the Edge-Cloud Continuum](https://orbilu.uni.lu/bitstream/10993/57361/1/Cost_aware_Scheduling_in_the_edge_cloud_continuum__IC2E_v3.0.pdf) — edge/cloud scoring and rescheduling context.
- [Latency-Aware Kubernetes Scheduling for Microservices Orchestration at the Edge](https://www.carlocentofanti.it/papers/latency-aware-kubernetes.pdf) — latency-aware placement context.
- [Kinitos: Dynamic network-aware scheduling and descheduling in Kubernetes clusters with mobile nodes](https://www.sciencedirect.com/science/article/pii/S1084804525000542) — network-aware scheduling/descheduling and an ARM64 testbed; direct precedent for both destination selection and runtime moves.
- [CosmoSpan: Toward adaptive workload scheduling in Kubernetes across the edge-cloud continuum](https://link.springer.com/article/10.1007/s10586-026-06669-7) — cross-layer scheduling/rescheduling with a physical multi-cluster validation scenario.
- [Custom Scheduling in Kubernetes: A Survey on Common Problems and Solution Approaches](https://doi.org/10.1145/3544788) — implementation choices and recurring scheduler-extension tradeoffs.
- Kubernetes contributors, [Topology-aware workload scheduling KEP](https://www.kubernetes.dev/resources/keps/5732/) — current ongoing API/plugin direction for topology-aware scheduling; verify release status before relying on it.

Search date: 2026-12-08. Venue fit, cited-work metadata, and current Kubernetes release details should be reverified when the implementation and full literature review begin.
