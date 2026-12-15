# Proposed MAPE-K and Node-Scoring Extension

This document is a design proposal for a future placement-aware version of SmartEdgeScheduler. The node-scoring model below is **not implemented or evaluated** by the current prototype and must not be presented as an experimental result.

## What the current prototype does

The evaluated simulator controls a selected workload using measured mean CPU utilization, a next-step estimate, battery and temperature state, threshold gates, a cooldown, and a learned or fallback action policy. Its Kubernetes integration can request eviction of selected running Pods. Kubernetes then recreates a managed Pod and the default kube-scheduler selects its node. The prototype does not score candidate nodes, modify kube-scheduler plugins, or make placement decisions.

## Candidate MAPE-K definitions

For a monitored workload (p) at time (t), define the observation as

\[
o_t=(u_t,\hat u_{t+1},m_t,\hat m_{t+1},\ell_t,b_t,T_t,q_t),
\]

where (u,m) are CPU and memory use, hats are forecasts, \(\ell\) is observed service latency, (b,T) are battery and temperature indicators where available, and (q_t) is recent disruption history. Missing measurements should be represented as missing, never silently replaced by measured values.

An exponentially weighted moving average can smooth noisy resource observations:

\[
\bar u_t=\alpha u_t+(1-\alpha)\bar u_{t-1},\qquad
\bar m_t=\alpha m_t+(1-\alpha)\bar m_{t-1},\quad 0<\alpha\le1.
\]

A hysteretic overload detector can use separate entry and exit thresholds:

\[
z_t=\begin{cases}
1,&z_{t-1}=0\ \land\ \bar u_t\ge\theta_{\rm on},\\
0,&z_{t-1}=1\ \land\ \bar u_t\le\theta_{\rm off},\\
z_{t-1},&\text{otherwise},
\end{cases}\qquad \theta_{\rm off}<\theta_{\rm on}.
\]

The Analyze phase can declare an SLO risk when the measured latency or a validated latency forecast exceeds its target, and can declare resource overload from smoothed CPU/memory plus forecasted demand. The Plan phase should act only when a risk persists for a configured number of observations, no cooldown is active, and a feasible destination exists. Following an action at tick \(t_a\), impose a cooldown \(t-t_a\ge C\) before another voluntary action. PDB, affinity, taint, topology, capacity, and workload-controller constraints are hard feasibility checks, not score bonuses.

## Proposed node score for a placement plugin

For Pod (p), first form the feasible node set

\[
\mathcal F(p)=\{n:\text{capacity, requests, selectors, affinity, taints, and topology constraints are satisfied}\}.
\]

For each feasible candidate node, compute projected post-placement CPU and memory utilization \(U_{n,p}\) and \(M_{n,p}\), normalized latency quality \(L_{n,p}\), a battery/energy suitability term \(B_{n,p}\) only when measured data and a stated objective exist, and a disruption/interference penalty \(D_{n,p}\). One possible score is

\[
S(p,n)=w_c(1-U_{n,p})+w_m(1-M_{n,p})+w_\ell L_{n,p}+w_b B_{n,p}-w_dD_{n,p},
\quad w_i\ge0,\quad \sum_iw_i=1.
\]

Select \(n^*=\arg\max_{n\in\mathcal F(p)}S(p,n)\), with deterministic tie-breaking. If \(\mathcal F(p)\) is empty, leave the Pod pending and report the binding constraint rather than weakening hard constraints. Latency quality should be normalized against an explicit service target, for example \(L_{n,p}=\max(0,1-\ell_{n,p}/\ell_{\rm SLO})\), using measured or validated predicted latency.

The weights, smoothing coefficient, persistence window, and cooldown must be selected on training workloads or preregistered; then frozen for evaluation. Report sensitivity to these settings and compare against default kube-scheduler, a static threshold/greedy policy, and an ablation. Do not tune weights on the test workloads. Evaluate placement quality, end-to-end latency and SLO violations, rescheduling overhead, overload frequency, and energy only with calibrated power measurements.

## Evaluation needed before claiming a scheduler

Implement this as a Kubernetes Scheduling Framework plugin (or define a different placement mechanism precisely), then run matched workloads on a multi-node cluster. The default scheduler baseline should use the same Pod requests, constraints, inputs, and workload replay. A separate eviction controller requires a descheduler-style baseline and should not be described as a direct replacement for kube-scheduler. Repeat across seeds and workload intensities; record raw Prometheus or equivalent time series, per-Pod scheduling events, eviction and recovery times, latency distributions, SLO violations, and node saturation. A single local Kind smoke test cannot establish superiority.
