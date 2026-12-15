# Literature Position and Validation Gaps

## Defensible Research Position

The manuscript evaluates an action-gated LSTM/DQN-style prototype in a reactive simulator. It does not propose a general-purpose Kubernetes scheduler, establish formal safety, or claim production readiness. “Action-aware evaluation” refers to post-action error stratification; the predictor does not receive action type or age as input.

The recent literature already includes learning-based edge schedulers and physical testbeds. EdgeTimer evaluates multi-timescale reinforcement learning with production traces; EPRS uses a Raspberry Pi 5 Kubernetes edge cluster; KMPS addresses multi-cluster edge-cloud scheduling; Kinitos studies dynamic network-aware scheduling/descheduling on an ARM64 testbed; and CosmoSpan validates a simulation scenario on a physical multi-cluster deployment. K8sSim compares simulator outcomes against real-cluster results using Alibaba traces. These works set a substantially higher external-validation bar than the current simulator permits. A 2026 review also surveys Kubernetes scheduling broadly. Citations and a bounded evidence map are in [LITERATURE_REVIEW.md](LITERATURE_REVIEW.md).

## Candidate Empirical Contribution

The limited contribution is a paired within-model report of forecast error, intervention behavior/cost, modeled battery and thermal indicators, and factual post-action error for one controller package and selected baselines. This is a candidate measurement contribution, not a demonstrated gap or novelty claim. ActTime highlights distinctions among forecast accuracy, intervention fidelity, and decision quality; this prototype measures factual error after actions but has no action-conditioned predictor, counterfactual rollout, or intervention-effect estimate.

## Current Evidence and Reproducibility

The primary evidence remains the fresh 20-seed, 200-tick paired replication, ten-seed post-hoc policy controls, same-seed predictor-only ablation, and separate five-seed migration-stress profile. The stress run's higher migration and disruption cost for the learned configuration is important counterevidence; it prevents an overall “better scheduler” claim. See [RESEARCH_SUMMARY.md](RESEARCH_SUMMARY.md) for numeric outcomes and [IEEE_PAPER.tex](IEEE_PAPER.tex) for the full results.

Forty saved exogenous inputs cover 20 seed labels and two profiles. Their hashes are in `traces/manifest.json`. The replay interface feeds identical pre-action CPU signals to the policies while retaining action feedback within each simulation. The paired assumption matrix changes action-effect/duration strength, intervention costs, and battery drain. These are selected hand-specified perturbations, not calibration ranges or simulator validation. Full matrix values are reported in `sensitivity/assumption-sensitivity.md` when generated.

## Remaining Gaps

| Gap | Current state | Evidence still needed |
|---|---|---|
| Simulator validity | Reproducible seeded model; sensitivity to selected assumptions | Calibrate or compare observed policy outcomes against a controlled Kubernetes testbed or validated simulator |
| Sensitivity coverage | Action effects/duration, action costs, CPU-driven battery drain; normal and migration-stress inputs | Vary workload intensity, temperature dynamics, resource heterogeneity, and model structure; justify parameter ranges |
| Independent reproducibility | Scripts, saved exogenous traces, hashes, per-run records and instructions are available | Execute on a second machine and report any version-dependent differences |
| Policy attribution | Main package, heuristic/moving-average baseline, threshold/no-action controls, predictor-only ablation | More policy-matched arms and prospective seed/protocol registration |
| Operational outcomes | Synthetic CPU, battery, temperature; no latency or throughput | Edge-device measurements of SLOs, power, availability, and disruption |
| Kubernetes integration | Simulator evidence only; action path and PDB preflight are not a validated policy integration | Scope target discovery; test PDB-aware evictions and disruption limits on a controlled cluster |
| Literature coverage | Documented rapid scoping search and representative evidence map | Database-exported searches, deduplication, independent screening, exclusion log and task-aligned comparison before any novelty claim |

These limits should appear in the manuscript. The paper's title remains unchanged, but its abstract and conclusion must state that results are simulator-only and do not demonstrate Kubernetes cluster scheduling performance.
