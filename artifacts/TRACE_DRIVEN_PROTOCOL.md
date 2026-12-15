# Trace-Driven Multi-Node Extension

## Data Source

The first candidate is the CODEF Dynamic Cloud–Edge Resource Demand Dataset (Zenodo DOI [10.5281/zenodo.19005332](https://doi.org/10.5281/zenodo.19005332)). Its record describes worker-level CPU and memory telemetry from controlled Kubernetes/K3s experiments, including pod-scaling and dynamic workload scenarios. The record reports 250,432 samples across about 280 hours and lists a CC BY 4.0 license. This is real Kubernetes experiment telemetry, but it is **not production-cluster workload telemetry**.

The Zenodo description gives conflicting sampling intervals: the overview says 30 seconds, while the data-generation section says 5 seconds. Resolve the actual interval from the archive timestamps and metadata before analyzing the traces. Record the interpretation in the experiment manifest.

The archive is now extracted at `codef/HEU-101092696-CODECO-CODEF/` (kept out of Git). The first imported slice uses Experiment 3's detailed `joinbyfield` exports. Run `npm run trace:import:codef` to create `data/normalized/codef-experiment3-worker.csv` and its manifest. The CODEF README describes controlled Kubernetes worker telemetry, not a production workload deployment. Do not commit the raw dataset to Git.

### First CODEF Import: Scope and Observed Characterization

The adapter pairs CPU and RAM series by timestamp overlap, computes CPU utilization as `100 - Idle`, and computes memory utilization as `Used / Total`. Seven consecutive one-hour segments pair at at least 99% timestamp coverage. Shared segment-boundary samples are checked for equality and de-duplicated. One CPU export and one RAM export are unmatched. The resulting series contains 5,040 unique samples from 2025-08-31 07:45 through 14:45, predominantly at five-second cadence, with one observed ten-second gap.

Descriptive result for this single worker series: mean CPU utilization 30.97%, median 13.90%, p95 92.05%, and maximum 99.95%; CPU was at least 70%, 80%, and 90% in 22.92%, 14.48%, and 6.83% of samples. Mean memory utilization was 38.00%, p95 39.11%, and maximum 41.47%; no sample reached 70%. These are correlated observations from one continuous series, not independent experimental replicates. The selected trace demonstrates a changing CPU load profile with relatively steady memory use; it does not test scheduler performance.

The export does not include worker identity or CPU core capacity. It therefore cannot establish simultaneous multi-node coverage, node heterogeneity, placement, migration effects, or a trace-driven policy win. CPU percentages alone cannot be converted to CPU-core demand. Keep this characterization separate from the simulator's synthetic multi-node policy comparisons. Further CODEF files and authoritative node inventory/run metadata are needed before multi-node replay can be claimed.

## Normalized Input

`scripts/normalize-multinode-trace.js` converts one source CSV to a normalized CSV. Required normalized columns:

| Column | Meaning |
| --- | --- |
| `trace_id` | Unique experiment run or scenario/cluster/run key; later paired inference uses this as its unit |
| `timestamp` | Original source timestamp, preserved without resampling |
| `node` | Worker/node identifier |
| `cpu_pct` | CPU utilization from 0 to 100 |
| `memory_pct` | Memory utilization from 0 to 100 |
| `cluster`, `scenario` | Optional provenance labels |
| `cpu_capacity_cores`, `memory_capacity_gib` | Optional node capacities; required by the counterfactual placement simulator |

Supply the actual source column names rather than relying on aliases when needed. Set CPU/memory mode to `fraction` only when values are ratios in `[0,1]`. Do not convert raw cores or bytes to percentages without a matching node capacity. If capacity is in a separate inventory CSV, set `TRACE_CAPACITY_CSV` to a file with `node,cpu_capacity_cores,memory_capacity_gib` and optional `cluster` columns. If the dataset lacks a run identifier, use its experiment, cluster, scenario, and repetition columns to construct a distinct trace ID; do not treat individual timestamps or nodes as independent replicates.

Example PowerShell setup (replace the placeholder source columns after inspecting the archive):

```powershell
$env:TRACE_SOURCE_CSV='data/raw/<selected CODEF file>.csv'
$env:TRACE_OUTPUT_CSV='data/normalized/codef-nodes.csv'
$env:TRACE_TIME_COLUMN='timestamp'
$env:TRACE_NODE_COLUMN='node'
$env:TRACE_CPU_COLUMN='cpu_pct'
$env:TRACE_MEMORY_COLUMN='memory_pct'
$env:TRACE_ID_COLUMN='run_id'
# Optional when capacities are stored in a separate inventory file:
# $env:TRACE_CAPACITY_CSV='data/raw/node-capacities.csv'
$env:TRACE_CLUSTER_COLUMN='cluster'
$env:TRACE_SCENARIO_COLUMN='scenario'
$env:TRACE_CPU_MODE='percent'
$env:TRACE_MEMORY_MODE='percent'
npm run trace:normalize
$env:TRACE_INPUT_CSV='data/normalized/codef-nodes.csv'
$env:TRACE_EXPERIMENT_LABEL='codef-descriptive'
npm run trace:summarize
```

The normalizer writes a SHA-256 manifest beside the normalized CSV. The summarizer writes per-trace CPU/memory distributions, sampling gaps, node coverage, and hot-node counts under `artifacts/trace-experiments/<label>/`. Its default descriptive cutoffs (80% CPU, 90% memory) are reporting thresholds only.

The initial counterfactual harness is `scripts/simulate-multinode-trace.js`. It requires both capacity columns. It compares recorded no-action playback with a threshold-triggered least-loaded policy; each simulated migration moves an equal fraction of the source trace's CPU-core and memory-GiB demand to a destination with headroom. That fraction is applied to the source's later trace demand too, preserving total modeled CPU and memory use while changing node distribution. Defaults are a 10% migration fraction, 80% CPU threshold, 90% memory threshold, and three-frame cooldown. Override these with `MIGRATION_FRACTION`, `CPU_OVERLOAD_THRESHOLD`, `MEMORY_OVERLOAD_THRESHOLD`, and `MIGRATION_COOLDOWN_FRAMES`. This effect model is a declared assumption, not observed Pod migration behavior.

Run it with:

```powershell
$env:TRACE_INPUT_CSV='data/normalized/codef-nodes.csv'
$env:TRACE_EXPERIMENT_LABEL='codef-counterfactual-v1'
npm run trace:simulate
npm run trace:infer
```

Run a sensitivity matrix over migration fractions (for example 0.05, 0.10, 0.20) and overload thresholds. Do not select a single effect size because it gives the preferred outcome.

## Evaluation Plan

1. Inspect archive structure, units, sampling cadence, cluster/node inventory, scenario labels, repeated-run IDs, missing intervals, and license attribution.
2. Retain only complete multi-node trace groups for the first replay; report excluded groups and gaps. Never shuffle time points.
3. Use trace ID (a complete cluster experiment run) as the inference unit. Replay the same exogenous trace for every policy. Keep run-level MAE/overload/cost rows and paired uncertainty; ticks are not independent samples.
4. Add node CPU-core and memory capacities before simulating placements. If inventory is absent, label capacities as synthetic and run a declared sensitivity analysis; do not call those counterfactuals observed cluster outcomes.
5. Start with no-action and the implemented deterministic threshold/least-loaded control. Adapt the learned controller only after defining how it selects a source and destination node. Include intervention counts, CPU and memory hot-node time, imbalance, and recovery after actions.
6. Do not infer Pod identity, latency/SLO, replicas, eviction success, PDB behavior, battery, temperature, or energy from worker utilization alone. These require separate measurements or explicit model assumptions and must be reported as such.
7. Freeze thresholds, trace filters, action-effect assumptions, outcomes, and statistical analysis before comparing controllers. Report all scenarios and adverse results.

This protocol's first deliverable is trace characterization. A trace-driven controller comparison is not publishable evidence until the worker-to-capacity/action model is specified and sensitivity-tested.
