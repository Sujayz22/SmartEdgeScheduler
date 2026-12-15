# Research Summary — Current IEEE Study

> This summary supersedes earlier pilot and pre-causal summaries. Canonical manuscript: [IEEE_PAPER.tex](IEEE_PAPER.tex).

## Framing and Causal Audit

SmartEdgeScheduler is evaluated as a strictly causal, closed-loop predictive resource controller across a 20-seed reactive simulator factorial matrix, a 10-seed migration-stress study, a 10-condition assumption and thermal-gain sensitivity suite, and a 25-window external CPU trace replay from CODEF Experiment 3. Auditing the repository uncovered a 1-step overlap in legacy contemporaneous MAE ($u_t - \hat{u}_{t+1|t}$); we retain legacy values for audit traceability and evaluate **strictly causal one-step-ahead error** ($\hat{u}_{t|t-1}$ vs. $u_t$) alongside a 3-channel **action-conditioned LSTM (`AC-LSTM`)**.

## Headline Evidence

- **20-seed factorial (`publication-factorial-20x200`):** `AC-LSTM+DQN` achieves Causal MAE `8.1422 ± 0.5336` (`20/20` wins vs. `baseline` `8.9930 ± 0.6070`; gain `0.8508`, 95% CI `[0.6324, 1.0692]`, $p=0.000002$; cost `5.2` vs. `17.0`). Unconditioned `LSTM+DQN` (`main`) achieves `8.2615 ± 0.6368` (`18/20` wins, $p=0.000402$). Isolated `LSTM+Heuristic` (`8.9456`, $p=0.8238$) and `MA+DQN` (`8.9086`, $p=1.0$) do not beat `baseline` alone, demonstrating closed-loop synergy.
- **Post-action conditioning:** `AC-LSTM+DQN` lowers 3-tick causal post-action MAE from `10.5016` to `9.1020` on normal load (`n=300`) and from `12.7440` to `11.5040` on 10-seed migration stress (`n=516`, `10/10` overall causal MAE wins over `main`, gain `0.8588`, 95% CI `[0.6017, 1.1159]`, $p=0.001953$).
- **Thermal-gain sensitivity (`2.5x`):** Under normal load with $2.5\times$ continuous heat gain, `main` incurs `31.8` thermal-violation ticks/run (`max 89.4 °C`, safety `51.5`) vs. `0` for `baseline` (`max 70.9 °C`, safety `96.95`), proving an action mask does not prevent passive load-driven thermal accumulation.
- **CODEF 25-window replay (`publication-codef-25x200`):** On 25 contiguous 200-tick windows of real worker CPU telemetry (`5,000` ticks), `AC-LSTM+DQN` achieves `7.9045 ± 3.7782` vs. `9.7584 ± 5.7337` (`19/25` wins, $p=0.014633$). On the 11 active bursty windows it wins `11/11` (`11.7863` vs. `15.8446`, $p=0.000977$); on the 14 low-load windows it emits `0/0` false interventions (`safety 100.0`).
- **Kubernetes 4-node Kind benchmark (`reproduction/kind-benchmark-suite/suite-summary.md`):** Across 18 matched 45s trials on Kubernetes v1.37.0 (80 ms HTTP SLO, `0%` errors), `smartedge` executed `18` live in-place CPU `/resize` calls (`150m -> 600m`, `0` restarts) under `cpu_burst_resize`—cutting post-adaptation `p95` from `450.43 ms` (`default`) and `468.39 ms` (`static_greedy`) to `182.86 ± 4.95 ms` (`p50`: `180.80 -> 57.49 ms`; SLO violations `83.7% -> 35.0%`)—and moved the `65 ms` `tc netem` Pod via `PlacementIntent` + `smartedge-extender` in `3/3` trials under `latency_asymmetry_reschedule`, cutting `p95` from `146.97 ms` to `84.64 ± 2.84 ms` (SLO violations `52.2% -> 7.9%`). Because Kind workers share one host, physical edge-hardware tests remain future work.

## Key Artifacts

- Manuscript & BibTeX: [IEEE_PAPER.tex](IEEE_PAPER.tex), [IEEE_REFERENCES.bib](IEEE_REFERENCES.bib)
- 20-seed factorial & controls: [report.md](comparisons/publication-factorial-20x200/report.md)
- 10-seed stress AC-LSTM study: [report.md](comparisons/publication-action-conditioned-stress-10x200/report.md)
- Sensitivity (original 8 + thermal $2.5\times$): [assumption-sensitivity.md](sensitivity/assumption-sensitivity.md), [temperature-sensitivity.md](sensitivity/temperature-sensitivity.md)
- CODEF 25-window trace replay: [report.md](comparisons/publication-codef-25x200/report.md)
- Figures & renderer: `figures/manuscript-*.png`, [render-manuscript-figures.py](../scripts/render-manuscript-figures.py)
- Kind placement/resize benchmark suite: [placement-prototype/benchmark/README.md](../placement-prototype/benchmark/README.md)
