# Research Summary — Current IEEE Study

> This file supersedes earlier pilot summaries. Use the final IEEE manuscript and experiment bundles listed below; older pilot results are not the current headline evidence.

## Research framing

The paper evaluates SmartEdgeScheduler as a simulator-based predictive-control prototype for edge workloads. It studies a closed-loop setting where policy actions can change later telemetry. Versioned exogenous CPU traces, SHA-256 manifests, replay support, and a paired sensitivity matrix make the key simulator inputs inspectable and selected model assumptions perturbable. The paper jointly reports prediction error, intervention behavior, modeled battery/thermal indicators, and post-action error. It makes no real-cluster or multi-node scheduling claim. The literature artifact is a structured rapid scoping search, not a completed systematic review, and the contribution remains provisional rather than an algorithmic novelty claim.

## Current evidence

The initial reactive comparison used ten paired seeds and 200 ticks per run. A fresh 20-seed replication then used separate workload, policy, and predictor random streams, matching exogenous workload innovations by seed. The full LSTM/DQN-style package achieved MAE `7.0608 ± 0.6290` versus `8.1894 ± 0.5394` for the moving-average/heuristic baseline; RMSE was `8.8565 ± 0.7356` versus `10.1789 ± 0.6503`. MAE was lower in all 20 pairs (paired improvement `1.1286` points; 95% paired-t CI `[0.8949, 1.3624]`; exact two-sided sign test `p=0.000002`). Mean intervention cost was `5.2` versus `17.0` units. The replication's post-action MAE was `8.8229` versus `8.9740` over 300 and 1014 pooled observations. Only two and one migrations occurred in the full and baseline policies.

Post-hoc policy controls on the first ten replication seeds showed lower MAE for the full controller than for threshold-based control (`7.1514` vs. `8.1254`; paired improvement `0.9740`, 95% CI `[0.6023, 1.3458]`, exact sign test `p=0.001953`) and no-action (`7.1514` vs. `8.2917`; improvement `1.1404`, 95% CI `[0.8475, 1.4332]`, `p=0.001953`). However, both simpler controls scored 100 on the repository-defined safety score versus 99.2 for the full controller; no-action also had lower intervention cost (0.6 vs. 5.5 units). These controls are exploratory, share seed labels, and are not multiplicity-adjusted.

The original same-seed predictor-only policy ablation achieved MAE `7.2094` versus `7.6463`, nine of ten paired wins, and mean intervention cost `6.5` versus `17.6`. It compares the learned control package against the same predictor with heuristic control; it does not isolate every component.

A separate five-seed, 200-tick migration-stress profile produced 46 versus 18 simulated migrations, mean disruption cost `54.8` versus `41.2`, and 57 versus 150 battery-critical ticks for the full package and baseline. Minimum battery was 14.4% and 13.7%. This result is exploratory (exact sign-test `p=0.0625`) and is not pooled with the primary protocol. The action mask blocks interventions after its critical threshold; it does not prevent load-driven battery drain or guarantee recovery.

The saved-trace sensitivity matrix replays ten seed pairs under two profiles and four assumption settings. MAE was lower for the full configuration in all ten pairs in every condition. Mean paired improvement ranged from `0.8107` to `4.8863` CPU points; the weakest-action normal-load condition had a 95% paired-t interval of `[0.6641, 0.9573]`. Stress profiles consistently showed higher disruption cost for the full configuration. Under weak actions, the stress profile averaged `0.9` thermal-violation ticks/run for the full configuration; under doubled battery drain, baseline averaged `1.4` depletion ticks/run while the full configuration had none. These are model-conditional sensitivity results, not calibrated or independent confirmations.

## Evidence files

- Manuscript: [IEEE_PAPER.tex](IEEE_PAPER.tex)
- References: [IEEE_REFERENCES.bib](IEEE_REFERENCES.bib)
- Reproduction and sensitivity protocol: [REPRODUCIBILITY.md](REPRODUCIBILITY.md)
- Literature search protocol and evidence map: [LITERATURE_REVIEW.md](LITERATURE_REVIEW.md)
- Saved-trace sensitivity results: [assumption-sensitivity.md](sensitivity/assumption-sensitivity.md)
- Exogenous trace and source hashes: `traces/manifest.json`, `source-manifest.json`
- Readiness and open work: [PUBLICATION_READINESS.md](PUBLICATION_READINESS.md)
- Complete artifact index: [SUBMISSION_BUNDLE.md](SUBMISSION_BUNDLE.md)
- Primary aggregate and paired inference: `comparisons/ieee-final-reactive-10x200/`
- Independent 20-seed replication and paired inference: `comparisons/ieee-extension-reactive-20x200/`
- Ten-seed exploratory control matrix: `comparisons/ieee-extension-controls-10x200/`
- Policy ablation: `comparisons/ieee-final-policy-ablation-reactive-10x200/`
- Exploratory migration stress: `comparisons/ieee-final-migration-stress-5x200/`

## Remaining publication work

Confirm author order, funding and acknowledgements with all authors, check venue fit/rules, obtain independent reproduction, and perform a database-backed literature review before any definitive novelty claim. Sensitivity checks cover selected action, cost, and battery assumptions but do not vary temperature gain or calibrate simulator effects. Two six-tick local Kind smoke checks verify idle and capped nonzero CPU Metrics API ingestion and modeled battery drain with cluster actions disabled; these are not policy or physical-cluster validation. The paper does not support claims about cluster performance, live migration, measured energy, latency/SLO, or formal safety. Replication and post-hoc controls were not prospectively preregistered. See the current [publication-readiness record](PUBLICATION_READINESS.md).
