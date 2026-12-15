# Destination Placement Prototype

This is an isolated implementation track. It does not modify the manuscript or the simulator's existing controller path. It supports **controller-selected initial placement and an experimental one-Pod reschedule**. The rescheduler reads live Metrics API CPU, compares the observed load and a short moving-average forecast with fixed prototype thresholds, ranks feasible nodes, persists a destination in a namespaced `PlacementIntent`, and calls the Kubernetes Eviction API. The replacement Pod's ReplicaSet owner UID lets the extender recover and enforce that exact target. The native scheduler still applies its Filter plugins first.

The rescheduler's CPU moving average is a simple prototype forecast, not the paper's trained LSTM or DQN. Battery telemetry is not used: Kubernetes Metrics Server does not report battery state, so this cluster experiment must not claim battery-aware scheduling. Default weights (`CPU .55`, `memory .30`, `latency .15`) are prototype constants, not tuned study parameters. If latency is missing, its weight is removed and the other active weights are renormalized. RTT must be supplied as the node annotation `smartedge.io/rtt-ms`; the planner never infers application latency from network shaping alone.

## Files

- `scoring.js`: pure request/capacity and weighted-score calculation.
- `prepare-pod.js`: reads a Pod JSON manifest, fetches nodes, existing Pod requests, and `metrics.k8s.io` node metrics; selects a target and prints an annotated manifest. `--apply` creates the Pod through the Kubernetes API.
- `server.js`: HTTP extender `Filter` endpoint and a JSON planning endpoint. Initial Pods pass through native feasible-node filtering; a Pod annotation or active owner-UID placement intent restricts the candidate list to the controller-selected node. If that node is unavailable, the replacement remains unscheduled and the failure is recorded.
- `adaptive-rescheduler.js`: isolated Metrics API-backed controller. It processes only controller-owned Pods matching the configured namespace/selector, creates one durable destination intent before eviction, honors PDBs via the Eviction API, and waits for a Ready replacement on the selected node before clearing intent. Default `SMARTEDGE_MAX_MOVES=1` limits the run.
- `placement-intent-crd.yaml`, `rescheduler-rbac.yaml`: durable intent type and least-purpose prototype RBAC for extender/controller.
- `workload.yaml`: three-replica CPU burner and PDB for a disposable Kind cluster.
- `scheduler-config.yaml`: example profile and extender configuration for a separately run scheduler instance.
- `extender-deployment.yaml`: in-cluster extender service. Build and load its image into the Kind cluster before applying.
- `scheduler-deployment.yaml`: isolated scheduler Deployment with a dedicated ServiceAccount and RBAC bindings; it handles only Pods that name the SmartEdge scheduler profile.

## Use

Build from the repository root and load the local image into the test cluster:

```powershell
docker build -f placement-prototype/Dockerfile -t smartedge-extender:dev .
kind load docker-image smartedge-extender:dev --name <cluster-name>
kubectl apply -f placement-prototype/extender-deployment.yaml
kubectl create configmap smartedge-scheduler-config -n smartedge-system --from-file=config.yaml=placement-prototype/scheduler-config.yaml --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f placement-prototype/scheduler-deployment.yaml
```

The scheduler manifest currently targets Kubernetes v1.37.0 to match the prior Kind test environment; change its image to the exact cluster minor version before use. The extender ConfigMap is created from `placement-prototype/scheduler-config.yaml`; the scheduler's service account uses a projected token and binds to Kubernetes' built-in scheduler roles. This is a local research deployment template, not a production security profile. The default kube-scheduler remains separate and handles Pods whose `schedulerName` is `default-scheduler`. Do not create Pods with the SmartEdge scheduler name until both the custom scheduler and extender are healthy; otherwise those Pods remain Pending.

The planner requires the Metrics API (for example, Metrics Server). Add optional RTT observations to node annotations before planning:

```powershell
kubectl annotate node <node-name> smartedge.io/rtt-ms=18 --overwrite
```

### One-Pod destination-aware rescheduling experiment

Use only a disposable Kind cluster. The controller refuses to start unless live Kubernetes Metrics API input and explicit cluster-action opt-in are set. First install the intent API and refresh the extender with its service account/RBAC:

```powershell
$env:KUBECONFIG = Join-Path $env:TEMP 'smartedge-placement-kubeconfig'
.\.tools\kind.exe export kubeconfig --name smartedge-placement --kubeconfig $env:KUBECONFIG
kubectl apply -f placement-prototype/placement-intent-crd.yaml
kubectl apply -f placement-prototype/extender-deployment.yaml
kubectl rollout status deployment/smartedge-extender -n smartedge-system
kubectl apply -f placement-prototype/rescheduler-rbac.yaml
```

Label only the three disposable workers `edge-role=worker`, annotate their measured or explicitly synthetic RTT values, then apply the workload:

```powershell
kubectl label node <worker-1> <worker-2> <worker-3> edge-role=worker
kubectl annotate node <worker-1> smartedge.io/rtt-ms=8 --overwrite
kubectl annotate node <worker-2> smartedge.io/rtt-ms=24 --overwrite
kubectl annotate node <worker-3> smartedge.io/rtt-ms=42 --overwrite
kubectl apply -f placement-prototype/workload.yaml
kubectl rollout status deployment/smartedge-cpu-burner
```

After confirming all three replicas are Ready and Metrics API values exist, start the controller in a separate PowerShell window. It keeps running until its one move completes or a recovery condition needs attention:

```powershell
$env:ENABLE_CLUSTER_ACTIONS = "true"
$env:USE_KUBERNETES_METRICS = "true"
$env:CLUSTER_VALIDATION_NAMESPACE = "default"
$env:CLUSTER_VALIDATION_SELECTOR = "app=smartedge-cpu-burner"
$env:SMARTEDGE_MAX_MOVES = "1"
node placement-prototype/adaptive-rescheduler.js
```

Observe `kubectl get pods -l app=smartedge-cpu-burner -o wide`, `kubectl get placementintents -A -o yaml`, `kubectl get events --sort-by=.lastTimestamp`, and extender/controller logs. A successful mechanics result requires a source Pod eviction, a new Ready Pod on the logged `targetNode`, intent cleanup, and all three replicas restored. If the scored destination is infeasible, the extender keeps the replacement Pending and reports the selected node failure; if a PDB blocks eviction, the source remains running and the intent is removed. The short-lived intent is recovery metadata, not a transactional scheduler guarantee.

Provide a `core/v1` Pod JSON with requests and, if relevant, a `nodeSelector`. Preview the chosen destination without creating the Pod:

```powershell
node placement-prototype/prepare-pod.js .\placement-prototype\examples\edge-pod.json
```

To create it after the custom scheduler profile and extender are confirmed healthy, append `--apply`. The script's capacity and selector checks are conservative prechecks, not a replacement for scheduler filters; the extender intentionally fails closed if the native scheduler does not consider the selected target feasible.

## Current limitations and next engineering step

Two single-Pod runtime moves have now completed in the four-node Kind cluster, including a corrected repeat with cluster-wide requested-capacity accounting. See the [captured rescheduling runs](../artifacts/reproduction/placement-prototype-kind-2026-12-08/adaptive-reschedule-2026-12-08/README.md). This remains a mechanics prototype: it permits one outstanding intent per ReplicaSet owner, does not cover multi-controller rollout races, and does not yet provide rollback when a target remains infeasible. The local CPU average is not a trained predictive model; battery is not available from Metrics Server. No claim of advantage over Kubernetes' default scheduler follows from these moves or the prior initial-placement smoke run. A study still needs repeated controlled trials, valid physical RTT measurements, default-scheduler and static-greedy baselines, workload-level latency/SLO outcomes, and independent reproduction.

Planner feasibility prechecks cover readiness, unschedulable nodes, `nodeSelector`, taints/tolerations, and CPU/memory requests. Kubernetes' native filters remain authoritative for node affinity, topology spread, volumes, ports, and other constraints. Restartable init-container sidecar accounting, Pod overhead, extended resources, and accelerator resources are not yet modeled. Unknown or stale RTT should be treated as missing.

## First cluster smoke run

A single paired Kind v1.37.0 smoke run completed on 2026-12-08: the planner selected a node using manually supplied RTT annotations; the extender restricted the feasible node list to that target; Kubernetes bound and started the Pod there. An identical-request Pod on the default scheduler chose a different worker. See the [captured evidence and limits](../artifacts/reproduction/placement-prototype-kind-2026-12-08/README.md). This proves the destination-enforcement mechanism works for this case; it does not show policy benefit or measured latency improvement.
