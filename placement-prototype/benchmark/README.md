# Kind HTTP Latency & In-Place Resize Benchmark Suite

This directory implements the application-level HTTP workload, in-place CPU `/resize` target (`restartPolicy: NotRequired`), and matched-scenario latency benchmark harness specified in `artifacts/TITLE_VALIDATION_PROTOCOL.md`.

## Build and Deploy to Disposable 4-Node Kind Cluster

```powershell
# 1. Create 4-node Kind cluster and install Metrics Server
.\.tools\kind.exe create cluster --name smartedge-placement --config placement-prototype/kind-config.yaml
docker build -f placement-prototype/Dockerfile -t smartedge-extender:dev .
docker build -f placement-prototype/benchmark/Dockerfile -t smartedge-http-workload:dev .
.\.tools\kind.exe load docker-image smartedge-extender:dev smartedge-http-workload:dev --name smartedge-placement

# 2. Apply CRD, extender, custom scheduler, and HTTP workload
kubectl apply -f placement-prototype/placement-intent-crd.yaml
kubectl apply -f placement-prototype/extender-deployment.yaml
kubectl create configmap smartedge-scheduler-config -n smartedge-system --from-file=config.yaml=placement-prototype/scheduler-config.yaml --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f placement-prototype/scheduler-deployment.yaml
kubectl apply -f placement-prototype/rescheduler-rbac.yaml
kubectl apply -f placement-prototype/benchmark/workload-deployment.yaml
```

## Run SmartEdge Controller with LSTM + In-Place Resize + Hysteresis

```powershell
$env:ENABLE_CLUSTER_ACTIONS = "true"
$env:USE_KUBERNETES_METRICS = "true"
$env:CLUSTER_VALIDATION_NAMESPACE = "default"
$env:CLUSTER_VALIDATION_SELECTOR = "app=smartedge-http-workload"
$env:SMARTEDGE_PREDICTOR = "lstm"
$env:SMARTEDGE_ENABLE_RESIZE = "true"
$env:SMARTEDGE_PERSISTENCE_K = "2"
$env:SMARTEDGE_COOLDOWN_MS = "30000"
$env:SMARTEDGE_MAX_MOVES = "3"
$env:SMARTEDGE_DECISION_LOG = "artifacts/reproduction/kind-benchmark/decisions.jsonl"
node placement-prototype/adaptive-rescheduler.js
```

## Measure Matched HTTP Request Latency (`p50`, `p95`, `p99`)

```powershell
node placement-prototype/benchmark/run-matched-benchmark.js --policy smartedge --scenario cpu_burst --duration-sec 60 --slo-ms 80
```
