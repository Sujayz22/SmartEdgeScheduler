# Four-node local Kind integration smoke test

Date: 2026-12-08 (Asia/Kolkata)

## Scope

This is one integration smoke run, kept separate from the seeded simulator experiments. It checks Kubernetes Metrics API ingestion, the controller's scoped eviction request, PDB enforcement, replica recovery, and a Linux traffic-control delay. It is not a scheduler comparison or a production/physical-edge evaluation.

## Environment

- Kind v0.33.0; Kubernetes v1.37.0; checksum-verified `kubectl` v1.37.0 for final status checks.
- One control-plane container and three worker containers on the same Windows/WSL2 laptop; Docker Engine v29.2.1, 8 CPUs and 7.6 GiB allocated to Docker.
- Metrics Server v0.9.1 supplied CPU readings from `metrics.k8s.io`. Its Kind-only `--kubelet-insecure-tls` workaround was needed because the node certificate did not include the container IP as a SAN.

## Workload and procedure

Three busy-loop Pods ran one per worker, each with a 100m CPU request and a 1 CPU limit. A PodDisruptionBudget (`minAvailable: 2`) protected the Deployment. A Redis client and server ran on separate workers. The controller ran for one tick, read only `edge-eval` Pods labelled `app=cpu-load`, and used its heuristic fallback. Battery and temperature were modeled values. The controller issued an actual eviction request within this test namespace.

Linux `tc netem` added 30 ms egress delay to the client worker's `eth0`. A short `redis-cli --latency` sample was recorded before and during shaping. The qdisc was removed immediately afterward; the final qdisc was `noqueue`.

## Observations

- All three CPU Pods were placed on different worker nodes and each reported approximately 1000m CPU.
- The controller read mean CPU utilization of 99.93 percentage points, predicted 54.99, and selected `MIGRATE`. Battery (99.8%) and temperature (33.7 C) were modeled.
- The Eviction API accepted one request. It rejected the other two with HTTP 429 because evicting either would violate `minAvailable: 2`. The Deployment recreated the evicted replica on its original worker; the Deployment returned to 3/3 Ready and the PDB again reported 1 disruption allowed.
- Redis latency output reported 0.21 ms average over 98 samples before shaping and 30.40 ms average over 25 samples with the 30 ms `tc` delay.

## Interpretation and limits

The run demonstrates an end-to-end Kubernetes integration path and PDB enforcement for a single fallback action. It does not measure a policy benefit, compare against `kube-scheduler` or another scheduler, evaluate application SLOs, or show heterogeneous hardware behavior. All node containers shared one host; CPU limits and traffic shaping emulate selected constraints, while battery and temperature were not physical measurements. The controller does not consume network latency and does not score candidate nodes for placement.

## Reproduction materials

- `artifacts/kind-edge-eval.yaml` and `artifacts/kind-multinode-workload.yaml`
- `artifacts/reproduction/kind-smartedge-2026-12-08/controller-live-eviction-3.log`
- `artifacts/reproduction/kind-smartedge-2026-12-08/controller-live-eviction-3.csv`
- `artifacts/reproduction/kind-smartedge-2026-12-08/redis-latency-baseline.txt`
- `artifacts/reproduction/kind-smartedge-2026-12-08/redis-latency-netem-30ms.txt`
- Node, Pod, Metrics Server, PDB, event, and qdisc snapshots in this directory.

The temporary kubeconfig is ignored by Git. The cluster is local and must be recreated to repeat the run.

The temporary four-node cluster and its temporary kubeconfig were removed after evidence capture on 2026-12-08. Recreate from the checked-in topology/workload manifests to repeat.
