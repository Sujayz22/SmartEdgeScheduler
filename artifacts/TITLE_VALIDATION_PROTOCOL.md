# Validation Protocol for a Destination-Selecting Kubernetes Resource Scheduler

**Purpose:** turn the title-level claim into a falsifiable, reproducible Kubernetes experiment. This is a research plan for the separate destination-selection track. It does not revise the existing simulator-study manuscript.

## 1. Proposed claim and title

The system must do all three things in the experiment:

1. Observe live workload and node state.
2. Choose a destination node (or a resource adjustment) using an adaptive policy.
3. Cause Kubernetes to honor that choice, then verify the replacement/resize reaches the intended state.

Possible title after this is implemented and evaluated:

> **A Self-Adaptive Resource Placement and Rescheduling Controller for Kubernetes Edge Clusters**

Use “prototype” or “Kind-emulated testbed” in the title/abstract if the evaluation only uses containers on one laptop. Use “edge clusters” without that qualifier only if the tested hardware and claims justify it.

Do not call Pod eviction “live migration.” Eviction terminates a Pod and its workload controller creates a replacement. The replacement is then scheduled. Do not use `spec.nodeName` to force a result; it bypasses the scheduler and cannot demonstrate scheduler enforcement.

## 2. What exists now

The isolated `placement-prototype/` has demonstrated a controller-selected node intent being enforced for a replacement Pod in a four-node Kind cluster. Two one-Pod mechanics runs completed; the corrected run used live Metrics Server CPU, all-Pod node-request accounting, an owner-UID-scoped intent, PDB-aware eviction, and extender filtering to one target node. The workers shared one laptop and RTT values were manually assigned. This establishes a path through Kubernetes APIs; it does not establish scheduler benefit, edge hardware behavior, or end-to-end latency gains.

The current rescheduler is still a small prototype: it uses a moving average and fixed thresholds, is separate from the paper's trained LSTM/DQN path, does not perform in-place resource resizing, and has only been exercised on a few moves. Those are explicit implementation tasks below.

## 3. Architecture that satisfies the title

```text
Metrics Server / Prometheus / client probes
                    │ live, timestamped observations
                    ▼
        Adaptive controller (MAPE-K)
         ├─ forecast and overload/SLO analysis
         ├─ feasible-node score and stay-vs-move decision
         ├─ optional CPU/memory resize decision
         └─ durable one-replacement destination intent
                    │
       ┌────────────┴─────────────┐
       ▼                          ▼
In-place Pod /resize       Eviction API (PDB guarded)
                                  │ replacement Pod
                                  ▼
                 Scheduler Filter/Score extension
                 preserves native hard filters;
                 enforces the controller's target
```

The controller chooses the target. A native scheduler extension enforces it only among nodes that pass Kubernetes' normal hard constraints. A Scheduling Framework `Filter`/`Score` plugin is the strongest long-term integration; the existing HTTP extender is acceptable for the initial end-to-end prototype if it fails closed for an active intent and its overhead/reliability are measured. Kubernetes' framework explicitly separates hard filtering from node scoring and final selection. [Kubernetes Scheduling Framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/)

### Candidate planning rule

For Pod (p) on source node (n_0), form a feasible set using Kubernetes' scheduler filters and declared Pod constraints. Score only feasible nodes using live, fresh measurements:

\[
S(p,n,t)=w_c q_{cpu}+w_m q_{mem}+w_l q_{latency}-w_r C_{reschedule}
\]

where higher (q) means better projected CPU headroom, memory headroom, and measured application-path latency; (C_{reschedule}) captures restart/recovery disruption. Normalize weights and freeze them before the held-out runs. Missing or stale required latency should be reported and handled using a declared fallback, never silently treated as zero latency.

Move only when the target is feasible and its score exceeds staying by a fixed margin for (K) consecutive samples, cooldown has expired, and the Eviction API/PDB allows the disruption. Persist source UID, target, score components, decision time, and expiry before eviction. Verify the replacement is Ready on the selected target; count a different node, timeout, or failed bind as a failed decision.

Do not call fixed thresholds “adaptive thresholds.” To test adaptation, define the update mathematically (for example, a bounded EMA threshold), use separate training/pilot data to set parameters, and compare it with a fixed-threshold ablation.

## 4. Real resource resizing

The paper's `RESIZE` action is simulated and its cluster resize path is log-only. To support a resource-scheduler claim, implement and observe an actual CPU/memory request/limit change.

Kubernetes supports container-level in-place CPU and memory resize as a stable feature since v1.35, using the Pod `/resize` subresource. Verify the updated desired resources and the kubelet's reported resize conditions; a requested change can be pending if the node lacks capacity. Use CPU-only changes first to avoid container restart behavior, and keep sufficient headroom. [Kubernetes in-place container resize](https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/)

For Kubernetes v1.37 specifically, scheduler preemption for a deferred in-place resize is Alpha and disabled by default. Do not rely on it for the first evaluation; treat a deferred resize as a recorded failure or retry according to a predeclared policy. [Kubernetes v1.37 resize-preemption status](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/#preemption-for-in-place-pod-resize)

Keep **vertical resize** and **node rescheduling** as separate decisions and report them separately. Otherwise a reviewer cannot tell which action caused an observed benefit.

## 5. Minimum experimental testbed

### Stage A: laptop-based Kubernetes proof

Use the existing four-node Kind cluster (one control plane, three workers) to prove control flow and repeatability:

- Keep the custom scheduler profile separate from `default-scheduler`.
- Label worker capacity tiers and apply CPU/memory limits to emulate different resource budgets.
- Keep Metrics Server enabled for real Kubernetes CPU/memory measurements.
- Run an HTTP workload and a separate client/load generator. Export request latency percentiles and request rate; do not use node RTT annotations as a substitute for application latency.
- Use `tc netem` only as a controlled network-delay treatment. Record the configured delay and independently measure the client-to-service latency.
- Start with safe synthetic workloads, CPU requests/limits, PDBs, and a one-move cap. Capture scheduler decisions, bound nodes, resize status, Pod readiness, PDB status, and events.

This can support “Kubernetes-integrated prototype evaluated in a Kind-emulated cluster.” It cannot support physically heterogeneous edge hardware, battery-life, or radio/network claims.

### Stage B: evidence for an edge-cluster claim

Use at least three separate worker machines with materially different CPU/memory capacity; ideally include an ARM device and a low-power x86/ARM node. Run K3s or a version-matched Kubernetes distribution. Run the workload client outside the worker cluster or at a declared edge client location. Record machine model, CPU governor, memory, OS/kernel, Kubernetes version, network topology, and power instrumentation if energy is claimed.

If physical devices are unavailable, keep the title and abstract explicit that the testbed is emulated. Do not describe Kind containers on one laptop as physical edge nodes.

## 6. Workload and scenarios

Use one reproducible stateless HTTP service with a CPU-controlled workload mode and a separate client. Pin the service image by digest. Record request/response logs and all workload generator settings.

Run at least these predeclared scenarios:

1. **Steady load:** check that the adaptive policy does not churn when there is no benefit.
2. **CPU burst:** step or replay a fixed request-rate trace to trigger a forecast/threshold response.
3. **Network asymmetry:** change measured client-to-service path latency while keeping CPU capacity similar.
4. **Resource asymmetry:** vary worker CPU/memory capacity or impose controlled quotas.
5. **Recovery:** return load/network to baseline and measure whether the policy stabilizes without ping-pong.
6. **Constraint case:** make the top-scoring target infeasible and confirm native filters reject it; the controller must replan or report failure rather than claim success.

For every scenario, predefine the trigger condition, workload duration, warm-up, cooldown, SLO, number of independent repetitions, and stopping rule. Use a pilot to estimate run-to-run variability and choose repetitions for the primary outcome; do not select the number after seeing which policy wins.

## 7. Policies and fair comparisons

### Initial placement

- **Default:** stock kube-scheduler with the same requests, labels, affinity, taints, and workload.
- **Static greedy:** same feasible set, fixed resource/latency score, no forecast or adaptive threshold.
- **Proposed:** forecast plus declared adaptive decision rule, destination score, intent enforcement, and cooldown.

### Rescheduling

The default scheduler does not periodically rebalance already-running Pods, so it is not a like-for-like rescheduling baseline by itself. Compare:

- **No rescheduling** (stay put).
- **Static rescheduler** (same target score, fixed overload threshold and no forecast adaptation).
- **Proposed adaptive rescheduler**.
- Optionally, a task-matched Kubernetes Descheduler policy as an additional reference, with the exact policy/limits documented.

Keep Pod requests, hard constraints, workload traces, start state, SLO, and cluster capacity matched. Randomize policy run order and reset the cluster/workload state between runs. Use the same exogenous request trace for each paired run.

## 8. Outcomes to collect

### Primary outcome

Choose **one** primary outcome before running the confirmatory experiment. For an edge-aware scheduling claim, a strong choice is per-run p95 end-to-end request latency under an explicit SLO. If the paper is primarily about resource allocation, choose a declared service-level outcome and justify it.

### Secondary outcomes

- p50, p95, and p99 request latency; throughput and error rate.
- SLO violation fraction and longest continuous violation interval.
- CPU throttling, requested/used CPU and memory by node, overload duration, and imbalance.
- Pod scheduling latency, target-choice correctness, and extender/plugin decision overhead.
- Number of resizes, evictions, PDB rejections, failed intents, and placement failures.
- Time from decision to replacement Ready; downtime/unavailability during a move.
- Energy only if measured using a documented power meter or device telemetry; report the instrument and sampling method.

Treat a move as a **success** only when the actual replacement is Ready on the chosen target and the primary service outcome improves without violating availability constraints. A score increase by itself is not a service benefit.

## 9. Safety and correctness checks before performance runs

1. A valid target is honored, and all non-target nodes are rejected by the active intent.
2. An unavailable/infeasible target does not silently fall back to an arbitrary node.
3. A PDB rejection leaves the workload available and does not create a stale intent.
4. Controller restart during eviction recovers from durable intent without repeated eviction.
5. Only one Pod per workload owner is disrupted at a time; rollout and replica concurrency are exercised.
6. A replacement timeout clears/replans intent according to documented rules.
7. Resize requests are bounded; pending/failed kubelet resizes are detected and logged.
8. Cooldown and score margin prevent oscillation when node scores are close.

These are correctness gates, separate from performance results.

## 10. Analysis and evidence package

- Primary unit: one complete run, not each 5-second metric sample.
- Pair runs by workload trace and scenario. Report paired effect size, confidence interval, and individual-run spread.
- Publish raw timestamped metrics, policy configs, workload traces, node inventory, scheduler decisions, and failed runs.
- Preserve the selected destination, score components, source/target, actual bound node, and readiness time for each decision.
- Separate exploratory tuning runs from held-out confirmatory runs.
- Ask a second researcher to run the documented reproduction from a clean checkout.
- Complete the database-backed literature search with deduplication and independent screening before claiming novelty.

## 11. Stop/go criteria for publication claims

### A claim about controller-selected placement is supported only if

- the controller computes the target from declared live inputs;
- Kubernetes filters that target through normal hard constraints and binds the replacement there;
- failures and recovery are captured;
- the behavior repeats across declared scenarios.

### A claim about better edge service performance additionally requires

- fair default and static-policy comparisons;
- repeated held-out trials;
- a measured application outcome such as p95 latency/SLO or throughput;
- no hidden use of synthetic RTT as if it were measured service latency.

### A claim about physical edge energy additionally requires

- a physical edge testbed and direct, documented energy/power measurements. Simulated battery levels and laptop utilization do not meet this criterion.

## 12. What a panel can be told now

> “We have demonstrated that a controller can select a destination and that our Kubernetes extender can enforce it for a replacement Pod in a small Kind cluster. Our next experiment measures whether that decision improves application latency or resource balance against stock and static baselines under repeated, controlled workload and network conditions. The current run is a mechanics check, not a performance result. If we only have the laptop testbed, we will label it as emulation; an edge-hardware claim needs separate physical nodes.”

## Official Kubernetes references

- [Scheduling Framework](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) — native Filter and Score extension points.
- [Container resource resize](https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/) — in-place CPU/memory resize, stable since Kubernetes v1.35.
- [Resize-related preemption](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/#preemption-for-in-place-pod-resize) — Alpha and disabled by default in Kubernetes v1.37.
