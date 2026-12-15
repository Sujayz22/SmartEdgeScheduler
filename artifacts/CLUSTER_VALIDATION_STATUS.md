# Kubernetes Validation Status

Entries below are chronological. The latest dated section supersedes earlier snapshots about Metrics API availability.

Date checked: 2026-11-17.

The current context is `kind-smartedge-validation`. The read-only PDB preflight was run with namespace `smartedge-validation` and selector `app=edge-validation`.

Result: two matching Pods were Running and Ready. The applicable PDB, `edge-validation-pdb`, reported `currentHealthy=2`, `desiredHealthy=1`, and `disruptionsAllowed=1`. The preflight therefore reports that one eviction is currently allowed by the PDB. No eviction, cordon, resize, or other cluster mutation was attempted.

The preflight is available as `npm run cluster:pdb-preflight`. It requires both `CLUSTER_VALIDATION_NAMESPACE` and `CLUSTER_VALIDATION_SELECTOR`, lists only matching Pods and applicable PodDisruptionBudgets, and reports `disruptionsAllowed`.

Cluster actions are additionally disabled unless `ENABLE_CLUSTER_ACTIONS=true`. This check is a PDB-aware readiness observation; it does not demonstrate that the scheduler's action path successfully performs a migration or eviction.

## Follow-up Check (2026-11-17)

A new read-only preflight attempt from the restricted execution environment failed before receiving a Kubernetes response (`connect EACCES 127.0.0.1:58261`). The earlier snapshot above is retained as historical evidence only; current Pod/PDB readiness is unverified. No cluster mutation was attempted.

## Follow-up Check (2026-12-07)

The initial check in this session found the Docker engine stopped and the API endpoint unavailable. After the user started Docker, a read-only check succeeded against context `kind-smartedge-validation` at `https://127.0.0.1:58261`:

- Node `smartedge-validation-control-plane`: Ready.
- Two `app=edge-validation` Pods: Running and Ready.
- `edge-validation-pdb`: `currentHealthy=2`, `desiredHealthy=1`, `disruptionsAllowed=1`.
- The repository's read-only PDB preflight returned `safeToAttemptOneEviction=true`.
- `kubectl top pods -n smartedge-validation` reports `Metrics API not available`; the cluster has no Prometheus Service. Real cluster CPU telemetry is therefore not configured in this testbed.

No eviction or other cluster mutation was attempted. The controller now requires `CLUSTER_VALIDATION_NAMESPACE` and `CLUSTER_VALIDATION_SELECTOR` and lists only matching Pods in that namespace. Cluster actions remain disabled unless `ENABLE_CLUSTER_ACTIONS=true`. This confirms workload/PDB readiness only; without CPU metrics, it is not a scheduler-performance result. Battery/temperature values are modeled estimates when no sensor file is available, not physical measurements.

## Follow-up Check (2026-12-07, Metrics API Integration)

After the user started Docker, the local cluster became reachable with elevated access. The cluster is a single-node Kind cluster (`kind-smartedge-validation`) on Kubernetes v1.37.0. Metrics Server v0.9.1 was installed from the upstream release manifest; the downloaded file SHA-256 is `3c7f57cdbee0f57fb0259a150e8f6d6cb4f29d72d1aa5dce8803151dd6d4c2a1`. The Metrics APIService reports Available=True. The Kind kubelet certificate does not contain the node IP SAN, so the local-only patch in `k8s/metrics-server-kind-tls-patch.json` enables `--kubelet-insecure-tls`. This is a test-cluster workaround, not a production configuration.

The controller was run for six ticks using `USE_KUBERNETES_METRICS=true`, namespace `smartedge-validation`, selector `app=edge-validation`, one-second intervals, and `ENABLE_CLUSTER_ACTIONS=false`. It ingested two Pod CPU records from the Kubernetes Metrics API on each tick; both `pause` containers were idle and reported 0m. The controller selected IGNORE on all six ticks. The dedicated captured log is `artifacts/reproduction/cluster-kind-smoke-2026-12-07.csv`. The fallback battery state decreased from 100.0% to 99.7%; this is modeled telemetry with an idle-drain term, not a battery measurement. The temperature field is also modeled.

The read-only PDB preflight was rerun: both validation Pods were Ready, and `edge-validation-pdb` had `disruptionsAllowed=1`. No eviction or cordon was attempted. The idle run demonstrates that the local controller can ingest Kubernetes CPU metrics and that its non-reactive modeled battery does not remain fixed at 100%. It does not validate scheduler benefit, the simulator's action effects, PDB enforcement during eviction, physical hardware, or production performance. Metrics Server supplies short-window resource metrics; it is not a precision monitoring system.

## Follow-up Check (2026-12-07, Capped CPU Probe)

A separate one-shot Pod, `edge-cpu-probe`, was launched in `smartedge-validation` with label `app=edge-cpu-probe`, CPU request 50m, CPU limit 200m, memory limit 64Mi, and a maximum 100-second Pod deadline. Its image (`redis:7-alpine`) was already cached locally and streamed into the Kind node; no image pull was needed. The Pod did not match the protected workload selector or PDB. `kubectl top` reported approximately 200m CPU for its container, and a six-tick controller run using the Kubernetes Metrics API recorded approximately 20.01 CPU percentage points per tick. Cluster actions were explicitly disabled; the controller selected IGNORE for all six ticks. The modeled battery moved from 99.9% to 99.5%. The CSV is `artifacts/reproduction/cluster-kind-cpu-smoke-2026-12-07.csv` and the reproducible bounded Pod spec is `k8s/cpu-probe.yaml`.

The probe was deleted after capture. A follow-up scoped preflight confirmed the original two application Pods remained Running/Ready and `edge-validation-pdb` again reported `disruptionsAllowed=1`. No application eviction or cordon was attempted. This demonstrates a capped nonzero CPU telemetry path and modeled battery response only; six ticks with cluster actions disabled do not demonstrate control efficacy, PDB enforcement, SLO benefit, energy savings, or edge hardware behavior.

## Follow-up Check (2026-12-08, Four-node Kind Integration Smoke Test)

A separate Kind cluster was created with one control-plane and three worker containers, all on the same Windows/WSL2 laptop (Kind v0.33.0, Kubernetes v1.37.0, Docker Engine v29.2.1). Metrics Server v0.9.1 provided live Pod CPU through the Kubernetes Metrics API. Three CPU-load Pods were spread one per worker and reached approximately 1000m each. A Redis client/server pair was placed across two workers; a 30 ms `tc netem` egress delay changed the short Redis latency average from 0.21 ms (98 samples) to 30.40 ms (25 samples). The qdisc was removed after the measurement.

One one-tick controller run used the heuristic fallback and read a mean Pod CPU value of 99.93 percentage points (predicted 54.99); battery and temperature remained modeled. It selected `MIGRATE`. The corrected CoreV1 eviction request succeeded for one Pod. Two additional requests received HTTP 429 from the PDB because it required two healthy replicas. The Deployment recreated the evicted replica on its worker; the Deployment returned to 3/3 Ready and the PDB returned to one allowed disruption. The run used only the temporary `edge-eval` test namespace.

This is a single local integration smoke test. The worker containers share host hardware; this does not compare schedulers, demonstrate policy benefit, measure service SLOs, or validate physical edge behavior. The prototype does not use network latency for decisions or score candidate nodes for placement. Raw logs and snapshots are in `artifacts/reproduction/kind-smartedge-2026-12-08/`. The temporary cluster is retained only until the evidence and paper rebuild are complete.

The temporary four-node smartedge-paper Kind cluster was deleted after capturing the run artifacts on 2026-12-08. The separate smartedge-validation cluster was not modified by cleanup.

## Follow-up Check (2026-12-15, Four-Node Kind Matched HTTP Latency & In-Place `/resize` Benchmark Suite)

Ran an 18-trial matched benchmark suite (`placement-prototype/benchmark/run-kind-suite.js`, 3 trials × 3 policies × 2 scenarios, 45s per trial) on the four-node `smartedge-placement` Kind cluster (Kubernetes v1.37.0, Metrics Server v0.9.1, custom `smartedge-scheduler` + HTTP extender, `agent: false` Service round-robin from an in-cluster client Pod against an 80 ms HTTP latency SLO):

1. **`cpu_burst_resize` (3 replicas, 100m request / 150m CPU limit, `concurrency=6`, `workMs=22`):**
   - `default` (`kube-scheduler`): post-adaptation `p50=180.80 ms`, `p95=450.43 ± 50.12 ms`, SLO violations `83.7%`, `0` resizes, `0` moves.
   - `static_greedy` (moving average, `K=1`, eviction-only): post-adaptation `p50=171.34 ms`, `p95=468.39 ± 16.53 ms`, SLO violations `76.7%`, `0` resizes, `0` moves (all 3 workers symmetrically loaded so no target exceeded the score margin).
   - `smartedge` (online LSTM + Kubernetes v1.37 `/resize` with `restartPolicy: NotRequired`): executed **18 live in-place CPU resizes** (`150m -> 600m`, `0` container restarts, `0` evictions), cutting post-adaptation `p50` to **`57.49 ms`**, `p95` to **`182.86 ± 4.95 ms`**, and SLO violations to **`35.0%`** (`0.0%` HTTP error rate).
2. **`latency_asymmetry_reschedule` (2 replicas starting on `worker2` with `25 ms` `tc netem` and `worker3` with `65 ms` `tc netem`, unshaped `worker` at `0.10–0.13 ms` measured ping RTT, `concurrency=4`, `workMs=12`, `45 ms` target):**
   - `default`: post-adaptation `p50=124.80 ms`, `p95=146.97 ± 1.30 ms`, SLO violations `52.2%`, `0` moves.
   - `static_greedy` (`K=1`): `3/3` destination-enforced `PlacementIntent` moves from `worker3` to `worker`, `p50=64.63 ms`, `p95=81.68 ± 1.73 ms`, SLO violations `6.3%`, `0%` errors.
   - `smartedge` (`K=2` persistence): `3/3` destination-enforced `PlacementIntent` moves from `worker3` to `worker`, `p50=64.67 ms`, `p95=84.64 ± 2.84 ms`, SLO violations `7.9%`, `0%` errors.

Raw per-trial results, pod snapshots, controller decision logs (`decisions.jsonl`), and events are archived in `artifacts/reproduction/kind-benchmark-suite/`. All temporary `tc netem` rules and the client Pod were removed after capture. Because all Kind nodes share one Windows/WSL2 laptop, this validates real Kubernetes APIs, CFS throttling relief, `/resize`, `tc netem`, and extender enforcement under emulation rather than physical edge hardware.
