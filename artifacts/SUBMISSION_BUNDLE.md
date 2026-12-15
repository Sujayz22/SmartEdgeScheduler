# IEEE Submission Bundle

## Canonical Files

- Manuscript source: [IEEE_PAPER.tex](IEEE_PAPER.tex) (updated with strictly causal 1-step-ahead metrics, 20-seed factorial ablation, `AC-LSTM`, $2.5\times$ thermal sensitivity, and 25-window CODEF replay; recompile with `tectonic` or `pdflatex` + `bibtex` to refresh the PDF)
- IEEE bibliography: [IEEE_REFERENCES.bib](IEEE_REFERENCES.bib)
- Readiness & remaining checklist: [PUBLICATION_READINESS.md](PUBLICATION_READINESS.md)
- Research summary: [RESEARCH_SUMMARY.md](RESEARCH_SUMMARY.md)
- Reproduction and sensitivity protocol: [REPRODUCIBILITY.md](REPRODUCIBILITY.md)
- Literature search protocol and evidence map: [LITERATURE_REVIEW.md](LITERATURE_REVIEW.md)
- 20-seed factorial & control matrix: [report.md](comparisons/publication-factorial-20x200/report.md)
- 10-seed migration-stress action-conditioned study: [report.md](comparisons/publication-action-conditioned-stress-10x200/report.md)
- Saved-trace sensitivity & $2.5\times$ thermal sensitivity: [assumption-sensitivity.md](sensitivity/assumption-sensitivity.md), [temperature-sensitivity.md](sensitivity/temperature-sensitivity.md)
- CODEF 25-window replay & window manifest: [report.md](comparisons/publication-codef-25x200/report.md), `traces/codef/manifest.json`
- Exogenous synthetic traces & hashes: `traces/`
- Source inventory: `source-manifest.json` (`npm run artifact:source-manifest`)
- Figures and generator: `figures/manuscript-*.png`, `../scripts/render-manuscript-figures.py`
- Local four-node Kind integration evidence: [Kind validation notes](reproduction/kind-smartedge-2026-12-08/README.md), [placement prototype rescheduler notes](reproduction/placement-prototype-kind-2026-12-08/adaptive-reschedule-2026-12-08/README.md)
- Kind HTTP `p95` latency & in-place `/resize` 18-trial benchmark suite & results: `../placement-prototype/benchmark/`, [suite-summary.md](reproduction/kind-benchmark-suite/suite-summary.md)
