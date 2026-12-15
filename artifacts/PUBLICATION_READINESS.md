# Simulator-Study Manuscript Readiness

## Current Study

The current manuscript is a simulator-based empirical paper. It evaluates a reactive CPU/battery/temperature simulator with three synthetic Pods over an initial ten-seed study, a fresh 20-seed replication, and exploratory ten-seed controls, each with 200 ticks per run. Paired variants use matched exogenous workload innovations, with workload generation, policy exploration, and predictor replay sampling on separate random streams.

Current canonical sources:

- IEEE conference manuscript: [IEEE_PAPER.tex](IEEE_PAPER.tex)
- IEEE BibTeX references: [IEEE_REFERENCES.bib](IEEE_REFERENCES.bib)
- Reproduction protocol: [FINAL_PROTOCOL.md](FINAL_PROTOCOL.md)
- Primary experiment: [ieee-final-reactive-10x200](comparisons/ieee-final-reactive-10x200/aggregate.md)
- Paired inference and denominators: [paired-inference.md](comparisons/ieee-final-reactive-10x200/paired-inference.md)
- Independent 20-seed replication: [aggregate](comparisons/ieee-extension-reactive-20x200/aggregate.md)
- Replication inference: [paired-inference.md](comparisons/ieee-extension-reactive-20x200/paired-inference.md)
- Exploratory controls: [matrix index](comparisons/ieee-extension-controls-10x200/baseline-matrix.md)
- Policy ablation: [ieee-final-policy-ablation-reactive-10x200](comparisons/ieee-final-policy-ablation-reactive-10x200/aggregate.md)
- Migration stress: [ieee-final-migration-stress-5x200](comparisons/ieee-final-migration-stress-5x200/aggregate.md)

## Supported Main Claim

In this specific simulator protocol, a fresh 20-seed paired replication found lower MAE and RMSE in all paired runs and fewer intervention-cost units for the full LSTM/DQN-style package than the moving-average/heuristic baseline. Ten-seed post-hoc controls also found lower MAE against threshold-based and no-action policies, but those policies had a slightly higher constructed safety score and no-action had lower cost. Treat these outcomes as evidence about this code and simulator configuration, not a general scheduler or production-cluster result. The primary unit of inference is one paired seed-level run.

The 20 normal-load replication runs include two versus one simulated migrations, so migration-specific error is not well estimated. Post-action error is descriptive and policy-dependent; unlike the initial comparison, the replication's mean post-action MAE is slightly lower for the full package. A separate five-seed migration-stress profile generated 46 versus 18 simulated migration actions, with higher disruption cost for the full package and battery-threshold crossings in both groups.

## Work Completed

- Added a critical-state action mask: resize and migration are rejected when simulated battery is below 20% or temperature is above 75 °C.
- Split workload, policy, and predictor randomness so matched seeds use the same exogenous workload draws and predictor sampling does not depend on policy exploration.
- Added boundary and random-stream unit tests.
- Re-ran the ten-seed reactive main comparison and paired predictor-only policy ablation with separated random streams.
- Ran a separate 20-seed reactive replication and exploratory ten-seed comparisons against threshold-based and no-action controls.
- Added a CODEF Experiment 3 importer, multi-node trace characterization tool, and explicitly labeled counterfactual least-loaded simulator. The imported CODEF slice is one worker time series (5,040 unique samples over seven hours), not multi-node input; its descriptive CPU p95 is 92.05% and memory p95 is 39.11%.
- Ran a five-seed migration-stress profile and reported it separately from the primary comparison.
- Added a paired inference report with an exact sign test, paired-$t$ interval, per-seed effects, and post-action denominators.
- Added a separate non-reactive node-metrics fallback: when no sensor file exists, modeled battery state now drains with CPU load and a configurable idle term. The reactive research-study battery transitions are preserved. Cluster Pod queries now require an explicit namespace and selector.
- Rechecked the live kind validation cluster after Docker started. Metrics Server 0.9.1 was installed from its pinned upstream manifest (SHA-256 recorded below); the Kubernetes Metrics API is available. Because the local Kind kubelet certificate lacks the node IP SAN, this test-only cluster uses `--kubelet-insecure-tls` via a separate patch file. A six-tick controller smoke run consumed real Kubernetes Metrics API samples from two idle Pods (0m CPU), kept cluster actions disabled, and wrote [the run CSV](reproduction/cluster-kind-smoke-2026-12-07.csv). Modeled battery decreased from 100.0% to 99.7%; battery is not hardware telemetry. The scoped PDB preflight reported two Ready Pods and one allowed disruption. This verifies local integration wiring only; it is not performance, energy, physical-cluster, or policy-effect evidence.
- Ran a second six-tick smoke check against a temporary, label-isolated CPU probe capped at 200m CPU/64Mi memory. Kubernetes Metrics API returned about 200m (controller input about 20.01% of one core); all actions remained disabled and the controller selected IGNORE. Modeled battery fell from 99.9% to 99.5%. The probe was deleted and the original two-Pod PDB preflight again passed. See [the probe CSV](reproduction/cluster-kind-cpu-smoke-2026-12-07.csv), [bounded Pod spec](../k8s/cpu-probe.yaml), and [cluster status](CLUSTER_VALIDATION_STATUS.md). This verifies only nonzero telemetry ingestion and modeled drain, not policy efficacy or energy.
- Verified and corrected references, including a recent 135-paper Kubernetes scheduling survey and current edge/Kubernetes systems.
- Exported 40 hashed pre-action CPU traces for 20 seeds and two workload profiles; added trace replay, run-level source hashes, and a wider source manifest.
- Ran eight ten-seed paired sensitivity conditions (two profiles × four assumption settings). MAE was lower in all pairs for each condition, while stress cases showed higher disruption cost for the learned package and isolated modeled thermal/battery violations.
- Documented a structured rapid scoping search and representative evidence map, explicitly labeled as non-systematic.
- The initial Tectonic build was blocked while the LaTeX bundle was uncached. After fetching the bundle, the manuscript compiled successfully to a nine-page letter-size PDF. The wide sensitivity table was reworked and the final TeX log has no overfull boxes, unresolved citations/references, or LaTeX errors. The build still emits underfull-box and fontconfig/font-substitution warnings; inspect the PDF visually before submission.
- Completed a clean-output-tree replay of the eight-condition, 160-run saved-trace sensitivity matrix. The comparator reports exact agreement for all non-timestamp metric values, aggregates, traces, and normalized manifests. This ran on the same host and installed dependencies, so independent second-machine reproduction remains outstanding.

## Target Venue

The current candidate is [IEEE IC2E 2027 Research Track](https://conferences.computer.org/IC2E/2027/cfp-main.html). Its call includes fog/edge computing and the cloud-edge continuum and invites fully developed research papers. The abstract deadline is April 16, 2027 and the full-paper deadline is April 23, 2027. Full papers for review are limited to nine double-column pages excluding references; the final paper is limited to 12 pages including references. The call specifies single-blind review and encourages open-source software and data. Fit is plausible, not assured: the study uses a hand-specified simulator, and the Kind check does not validate action effects or policy performance on a real cluster. Treat ACM/IEEE SEC 2027 as a stretch target because its call particularly encourages systems implementation and performance evaluation. Recheck rules and dates before submission.

## Remaining Before Submission

- Author names, affiliations, and email addresses have been inserted; Uma Maheswari G is listed as corresponding author. Confirm the order, spelling, and all addresses with every author before submission.
- Confirm funding and other acknowledgements. The draft discloses OpenAI Codex (GPT-6) for prototype/experiment code generation and editorial revision of reproducibility/validation-limitations statements; this reflects the work completed in this chat and must be checked by all authors against the complete project history and venue instructions.
- Review and finalize all manuscript text. IC2E 2027 requires disclosure of AI-generated content, including code, with the system and affected manuscript/code sections identified in the acknowledgments.
- Select a target venue and apply its page limit, anonymization, and data/code policy.
- Still needed: independent reproduction on another machine by another researcher; broader workload/action-parameter exploration (including temperature dynamics); and direct comparison with task-matched published methods.
- Calibrate or validate the simulator's action effects against an external source, or narrow the claims further to a comparison within the declared simulator.
- Obtain CODEF worker identity, CPU capacity, and run/topology metadata only if the paper is expanded to a trace-driven multi-node policy comparison. The current slice supports characterization only.
- Apply attribution for the CODEF CC BY 4.0 dataset and keep its controlled-testbed provenance distinct from production telemetry.
- Do not claim production Kubernetes performance, live migration, physical energy savings, latency/SLO benefit, or formal system safety. No such evidence is included.
- Local Kind smoke runs were recorded on 2026-12-07 with idle Pods and a separate CPU-capped probe (~200m). The controller ingested Kubernetes Metrics API data, all actions remained disabled, and modeled battery drained in both runs. The node is a single local Kind control-plane node; its TLS workaround is test-only. See [cluster validation status](CLUSTER_VALIDATION_STATUS.md). This is not independent reproduction, physical-cluster validation, or scheduler-performance evidence.
- The generated nine-page review PDF is [IEEE_PAPER.pdf](IEEE_PAPER.pdf); the editable source is [IEEE_PAPER.tex](IEEE_PAPER.tex). It is a compilable review draft, not a submission-ready claim of independent validation or venue compliance.

The literature artifact is a structured rapid scoping search, not a systematic review. It identifies relevant simulator-validation and real edge-cluster precedents, but it does not support an exhaustive novelty claim. A database-exported, deduplicated and independently screened review remains necessary before a definitive novelty statement.
