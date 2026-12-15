# IEEE Submission Bundle

## Canonical Files

- Manuscript source: [IEEE_PAPER.tex](IEEE_PAPER.tex)
- Review PDF: [IEEE_PAPER.pdf](IEEE_PAPER.pdf) (nine pages total; rebuild from source with Tectonic)
- IEEE bibliography: [IEEE_REFERENCES.bib](IEEE_REFERENCES.bib)
- Reproduction and sensitivity protocol: [REPRODUCIBILITY.md](REPRODUCIBILITY.md)
- Literature search protocol and evidence map: [LITERATURE_REVIEW.md](LITERATURE_REVIEW.md)
- Saved-trace sensitivity report: [assumption-sensitivity.md](sensitivity/assumption-sensitivity.md)
- Exogenous inputs and SHA-256 manifest: `traces/`
- Source inventory: `source-manifest.json` (regenerate with `npm run artifact:source-manifest`)
- Trace-driven extension protocol: [TRACE_DRIVEN_PROTOCOL.md](TRACE_DRIVEN_PROTOCOL.md)
- CODEF importer: `../scripts/import-codef-experiment3.py` (`npm run trace:import:codef`)
- Readiness and remaining work: [PUBLICATION_READINESS.md](PUBLICATION_READINESS.md)
- Initial main comparison: [aggregate](comparisons/ieee-final-reactive-10x200/aggregate.md)
- Independent 20-seed replication: [aggregate](comparisons/ieee-extension-reactive-20x200/aggregate.md)
- Replication paired inference: [inference report](comparisons/ieee-extension-reactive-20x200/paired-inference.md)
- Exploratory threshold/no-action controls: [matrix index](comparisons/ieee-extension-controls-10x200/baseline-matrix.md)
- Current predictor-only ablation: [aggregate](comparisons/ieee-final-policy-ablation-reactive-10x200/aggregate.md)
- Exploratory migration-stress run: [aggregate](comparisons/ieee-final-migration-stress-5x200/aggregate.md)
- Figures and their generator: `figures/manuscript-*.png`, `../scripts/render-manuscript-figures.py`

The paper is framed as a seeded reactive-simulator study with a descriptive seven-hour CODEF worker-trace characterization. CODEF does not validate the controller: node identity and CPU core capacity are absent from the imported exports. The paper does not claim production Kubernetes benefit, live migration, formal system safety, or physical energy savings. A saved-trace sensitivity matrix and literature scoping protocol are now available. IEEE IC2E 2027 is the current venue candidate, conditional on independent reproduction, author details, and venue compliance. Its call also requires explicit identification of AI-generated text.

Before submission, confirm author order and metadata with all authors, provide funding/non-AI acknowledgements, confirm the AI-use disclosure, obtain an independent second-machine reproduction, broaden sensitivity to workload intensity and temperature dynamics, and consider broader controls. A same-host clean-output replay now matches the canonical sensitivity artifacts, but it does not replace independent reproduction. A structured rapid scoping search is documented, but a database-backed independently screened review and definitive novelty claim are not complete. Two six-tick local Kind smoke runs confirm idle and capped nonzero CPU Metrics API ingestion and modeled battery drain with all cluster actions disabled; they are not scheduler-performance or physical-cluster results. See [cluster validation status](CLUSTER_VALIDATION_STATUS.md), the [idle CSV](reproduction/cluster-kind-smoke-2026-12-07.csv), and [capped-load CSV](reproduction/cluster-kind-cpu-smoke-2026-12-07.csv).
