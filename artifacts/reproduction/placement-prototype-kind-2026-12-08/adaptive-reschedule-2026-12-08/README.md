# Single destination-aware rescheduling mechanics run

## Environment and scope

- Date: 2026-12-08.
- Cluster: isolated Kind `smartedge-placement`, Kubernetes v1.37.0, one control plane and three workers.
- Signals: live CPU from Metrics Server; manually assigned node RTT annotations of 8, 24, and 42 ms; Pod latency target 50 ms.
- Workload: three `busybox` CPU burners, each capped at 500m CPU, with a PDB requiring two available replicas.
- Scope: one ReplicaSet-owned Pod move through the Kubernetes Eviction API and the custom scheduler extender. This validates mechanics only. It is not physical-cluster validation and does not measure service latency or benefit over the default scheduler.

## Corrected repeat: observed decision and result

After correcting node request accounting to include all Pods in the cluster, the controller observed Pod `smartedge-cpu-burner-bcfb8c6dc-4kw84` on `smartedge-placement-worker2` using 50.0% of one CPU core. Its configured measured-CPU threshold was 35%; the moving-average value was 50.0% from that single initial observation. Thus observed CPU triggered the move; this run is not evidence that prediction improved the decision.

The corrected controller scored candidates as follows:

| Candidate node | Score | Projected CPU | Projected memory | RTT input |
|---|---:|---:|---:|---:|
| `smartedge-placement-worker` | 0.934569 | 5.31% | 4.07% | 8 ms |
| `smartedge-placement-worker2` (source) | 0.898341 | 3.13% | 4.16% | 24 ms |
| `smartedge-placement-worker3` | 0.842510 | 3.75% | 3.62% | 42 ms |

The `0.03` minimum score-improvement rule was met (selected score gain `0.036228`). A durable intent was created before eviction. The extender later received replacement Pod `smartedge-cpu-burner-bcfb8c6dc-2wg9k` and recorded the owner-intent target as `smartedge-placement-worker`; it removed the other two feasible workers from that scheduling decision.

The source Pod was evicted. The corrected controller observed `deletionTimestamp` and waited without reissuing eviction. The replacement became Ready on the selected `smartedge-placement-worker`; the PDB status recorded 3 healthy replicas, 2 required, and 1 allowed disruption. Final state was 3/3 Pods Running and no remaining PlacementIntent.

An earlier exploratory run moved a Pod from the 42 ms worker to the same 8 ms target and recovered after a controller restart. The initial version of node accounting used only selected-workload Pod requests; treat that run as an intent/owner-recovery diagnostic. The corrected repeat above is the score-selection result to use for further engineering work.

## Diagnostic and limitation

The initial controller execution revealed that it retried eviction while the source Pod was terminating. The process was stopped; the replacement completed on the intended node while the durable intent remained. Recovery logic was changed to wait when a source has `deletionTimestamp`. The corrected repeat then exercised that wait path and completed without reissuing eviction.

One replacement briefly reported `ImagePullBackOff` because Docker Hub DNS was unavailable from the Kind node; its subsequent retry pulled the image, and the Pod became Ready. This did not change the target decision, but startup time from this run must not be used as a stable performance measurement.

The workload uses synthetic RTT annotations, all workers share one laptop, and the controller uses a one-sample mean with fixed thresholds and weights. It does not use the repository's trained LSTM/DQN policy, battery or temperature telemetry, latency probes, rollout coordination, rollback/replanning for an infeasible target, or repeated baselines. No scheduler advantage, energy benefit, predictive benefit, or application-SLO improvement is established.

## Files

- `intent-before-recovery.yaml`: durable intent recorded after the original source disappeared and before cleanup.
- `pods-after-eviction-before-recovery.txt`: replacement and remaining replicas after the move.
- `recovery-controller.log`: restarted controller confirmed the target and cleared the intent.
- `pods-final.txt`, `intents-final.txt`, `pdb-final.yaml`: final Pod, intent, and disruption-budget states.
- `events.txt`: scheduler, eviction, and container lifecycle events.
- `extender-decisions.log`: the owner-intent filter decision and target-only candidate set.
- `controller-decision-observed.txt`: controller's original live signal, candidate scores, and eviction action.
- `controller-corrected-accounting-run.log`: full corrected repeat, including measured CPU, ranked nodes, eviction, terminating-source wait, Ready replacement, and intent cleanup.
- `pods-corrected-run-final.txt`, `intents-corrected-run-final.txt`, `pdb-corrected-run-final.yaml`, `events-corrected-run.txt`, `extender-decisions-corrected-run.log`: corrected repeat's captured cluster state and scheduler evidence.
- `workload-stopped-after-capture.txt`: confirms the CPU burner workload was scaled to zero after evidence collection; its Deployment and PDB remain available for another controlled run.
