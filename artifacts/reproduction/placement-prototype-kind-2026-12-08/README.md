# Destination-Placement Prototype Smoke Run

## Scope

This is a single paired placement-mechanics check for the separate destination-selection track. It does not modify the manuscript or validate scheduler benefit. The test ran on an isolated Kind v1.37.0 cluster with one control plane and three workers, all sharing the same laptop.

## Procedure and observations

- The placement planner read live node capacity/request data and node CPU/memory through Metrics API. The node RTT values were **manually supplied test annotations**, not measured physical path latency: worker RTT values were 8, 24, and 42 ms; the sample Pod latency target was 50 ms.
- The planner selected `smartedge-placement-worker` with score 0.949032. It attached `smartedge.io/target-node=smartedge-placement-worker` and set `schedulerName=smartedge-scheduler`.
- The JavaScript extender received the Pod and the three worker nodes that passed the scheduler's built-in filters. It retained only the selected node.
- Kubernetes bound the Pod to `smartedge-placement-worker` and the container became Ready.
- A second Pod with identical CPU/memory requests and the default scheduler selected `smartedge-placement-worker2`.

The two chosen nodes differ, confirming the custom path enforced the controller's selected destination. The test uses synthetic RTT annotations and one Pod pair; it does not measure end-to-end application latency, SLOs, performance improvement, scheduler overhead, energy, or physical heterogeneity. It does not use the existing LSTM/DQN predictor and does not perform runtime rescheduling.

## Captured evidence

- `smartedge-pod.yaml`, `default-pod.yaml`: post-bind Pod specifications, annotations, scheduler names, and node assignments.
- `extender.log`: extender request fields, target, feasible candidates, and retained destination.
- `nodes.txt`, `node-metrics.txt`: node inventory and Metrics API sample.
- `events.txt`: Kubernetes scheduling and container events.

The isolated cluster `smartedge-placement` remains running for continued prototype work. After the later [single rescheduling run](adaptive-reschedule-2026-12-08/README.md), its three-CPU-burner Deployment was scaled to zero after final state was captured. The two original probe Pods remain idle sleep processes. Delete the cluster when finished with `kind delete cluster --name smartedge-placement`.
