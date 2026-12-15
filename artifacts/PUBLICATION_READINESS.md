# Simulator-Study Manuscript Readiness

## Current Study

The manuscript ([IEEE_PAPER.tex](IEEE_PAPER.tex)) has been upgraded from a simple reactive-simulator report to a **strictly causal, component-attributed evaluation** combining:

1. **20-seed $2\times 2$ factorial and control matrix** ([report](comparisons/publication-factorial-20x200/report.md)) across `action_conditioned` (`AC-LSTM+DQN`), `main` (`LSTM+DQN`), `predictor_only` (`LSTM+Heuristic`), `ma_dqn` (`MA+DQN`), `baseline` (`MA+Heuristic`), `hpa_like`, `conservative_heuristic`, and `no_action` on identical pre-generated normal-load exogenous traces (`50001`--`50069`).
2. **10-seed migration-stress action-conditioned study** ([report](comparisons/publication-action-conditioned-stress-10x200/report.md)) evaluating `AC-LSTM+DQN` vs. `main` vs. `baseline`.
3. **10-condition saved-trace sensitivity matrix** combining the 8 original conditions ([assumption-sensitivity.md](sensitivity/assumption-sensitivity.md)) with $2.5\times$ continuous temperature gain ([temperature-sensitivity.md](sensitivity/temperature-sensitivity.md)).
4. **25-window CODEF Experiment 3 external trace replay** ([report](comparisons/publication-codef-25x200/report.md)) covering all 25 contiguous non-overlapping 200-tick windows (`5,000` ticks) of real Kubernetes worker CPU telemetry (`11` active bursty windows, `14` low-load windows), with modeled action/battery/thermal transitions.
5. **Live 18-trial four-node Kind Kubernetes v1.37.0 benchmark** ([suite-summary.md](reproduction/kind-benchmark-suite/suite-summary.md)): Matched 3-trial comparisons of `default` `kube-scheduler`, eviction-only `static_greedy`, and `smartedge` (online LSTM + Kubernetes v1.37 in-place `/resize` + `K=2` hysteresis + `PlacementIntent` extender enforcement) across CPU burst and `tc netem` network-asymmetry scenarios under an 80 ms HTTP SLO (`0%` request errors).

## Key Verified Findings

- **Causal alignment audit:** Legacy contemporaneous error ($u_t - \hat{u}_{t+1|t}$) overlapped with $u_t$. Under strictly causal one-step-ahead evaluation ($\hat{u}_{t|t-1}$ vs. $u_t$), `AC-LSTM+DQN` achieves `8.1422 ± 0.5336` MAE vs. `8.9930 ± 0.6070` for `baseline` (`20/20` wins, paired gain `0.8508`, 95% CI `[0.6324, 1.0692]`, $p=0.000002$) and reduces cost from `17.0` to `5.2`.
- **Factorial attribution:** Neither `LSTM+Heuristic` (`8.9456`, $p=0.8238$) nor `MA+DQN` (`8.9086`, $p=1.0$) beats `baseline` alone; their combination (`main`, `8.2615`) succeeds because DQN reduces disruptive interventions (`337 -> 98` resizes), stabilizing the online LSTM.
- **Action conditioning:** `AC-LSTM+DQN` cuts 3-tick causal post-action MAE from `10.5016` to `9.1020` under normal load and from `12.7440` to `11.5040` under migration stress (`10/10` seed wins over `main`, $p=0.001953$).
- **Thermal-gain failure mode:** Under $2.5\times$ continuous heat gain on normal load, `main` accumulates `31.8` thermal-violation ticks/run (`max 89.4 °C`, safety `51.5`) vs. `0` for `baseline` (`max 70.9 °C`, safety `96.95`), proving an action mask cannot prevent passive thermal runaway when fewer resizes are issued.
- **CODEF 25-window replay:** `AC-LSTM+DQN` wins `11/11` active bursty windows vs. `baseline` (`11.7863` vs. `15.8446`, $p=0.000977$) and triggers `0/0` false interventions during the 14 low-load windows.
- **Four-node Kind v1.37.0 benchmark (`suite-summary.md`):** Across 3 matched 45s trials per policy under an 80 ms HTTP SLO (`0%` request errors):
  - `cpu_burst_resize`: `smartedge` executes `18` live in-place `/resize` calls (`150m -> 600m`, `0` restarts), cutting post-adaptation `p95` from `450.43 ± 50.12 ms` (`default`) and `468.39 ± 16.53 ms` (`static_greedy`) to **`182.86 ± 4.95 ms`** (`p50`: `180.80 ms -> 57.49 ms`; SLO violations `83.7% -> 35.0%`).
  - `latency_asymmetry_reschedule`: `smartedge` (`K=2`) moves the `worker3` (`65 ms` `tc netem`) Pod to unshaped `worker` (`0.10–0.13 ms` RTT) in `3/3` trials via `PlacementIntent` + `smartedge-extender`, cutting post-adaptation `p95` from `146.97 ± 1.30 ms` (`default`) to **`84.64 ± 2.84 ms`** (SLO violations `52.2% -> 7.9%`; `static_greedy` `K=1`: `81.68 ± 1.73 ms`, `6.3%`).

## Target Venue

**IEEE IC2E 2027 Research Track** (abstract April 16, 2027; full paper April 23, 2027; 9 double-column pages excluding references; single-blind review; AI-use disclosure required in Acknowledgments). Manuscript title is scoped as *"Self-Adaptive Predictive Resource Control for Edge Container Workloads: Causal Evaluation, Trace Replay, and Kubernetes Integration"* (Kind containers share one host; physical edge hardware remains future work).

## Verified Submission Build

- **LaTeX PDF & visual inspection:** Compiled [IEEE_PAPER.tex](IEEE_PAPER.tex) with Tectonic `0.17.0` (`.tools/tectonic.exe`) to [IEEE_PAPER.pdf](IEEE_PAPER.pdf): `9` total pages (`8` body pages + references ending on page 9, within IC2E 2027's 9-page limit excluding references), `0` overfull boxes, `0` undefined references/citations, and all 9 rendered pages visually inspected.

## Remaining Before Submission

1. **Independent second-machine reproduction:** Have a second researcher clone and run `npm ci`, `npm test`, `npm run artifact:publication`, and clean sensitivity replay on a separate machine.
2. **Database-exported systematic literature review:** Export and screen deduplicated records from IEEE Xplore / ACM DL / Scopus before any definitive novelty claim.
3. **Final author sign-off:** Confirm author details, funding, and AI-use disclosure text in `IEEE_PAPER.tex`.
