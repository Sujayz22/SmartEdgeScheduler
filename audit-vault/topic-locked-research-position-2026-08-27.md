# Topic-Locked Research Position - 2026-08-27

## Non-Negotiable Topic Boundary

The topic is fixed. Do not pivot away from SmartEdgeScheduler, Kubernetes-class edge scheduling, LSTM-style forecasting, or DQN-style control.

The acceptable refinement is:

> Safety-constrained, action-aware edge descheduling for Kubernetes-class clusters.

This keeps the original topic but makes the dissertation defensible.

## Why This Is Still The Same Topic

- The artifact still studies edge-aware Kubernetes scheduling.
- The predictor remains central.
- The learned controller remains central.
- Battery, temperature, and migration/resize cost remain the edge-specific constraints.
- The term "descheduling" is used because the current controller repeatedly acts on already-running workloads, which is closer to Kubernetes Descheduler than initial kube-scheduler placement.

## Research Story To Use

1. Kubernetes has mature mechanisms for placement, autoscaling, and policy descheduling.
2. Edge nodes introduce extra constraints: battery state, thermal state, and expensive disruption.
3. A learned controller must be safety constrained because unsafe exploration can trigger unnecessary migrations/resizes.
4. Actions change the future telemetry stream, so forecasting and control must be evaluated together.
5. The current evidence supports a predictor-only forecasting claim and an early safety-mask systems claim.

## Claims Allowed Right Now

- Predictor-only LSTM-style forecasting improves over a moving-average baseline in the static simulator.
- Safety-masked exploration improves the reactive 200-tick protocol compared with the heuristic baseline on MAE, RMSE, intervention cost, false interventions, and safety score.
- Static mode cannot prove causal scheduling benefit because actions do not affect simulator state there.
- The old 500-tick full-controller bundle should be presented as a limitation of unconstrained online policy behavior.

## Claims To Avoid

- Do not say the full controller universally beats the baseline.
- Do not say the artifact is production-ready Kubernetes scheduling.
- Do not say static-mode results prove battery or thermal survivability.
- Do not say the DQN implementation is mature deep RL unless replay, target networks, normalization, and stronger training controls are added.

## Literature Anchors

- Kubernetes scheduler: placement of newly created unscheduled Pods.
- Kubernetes Scheduling Framework: native scheduler extension path.
- Kubernetes Descheduler: policy-driven eviction of already-running Pods.
- Pod Disruption Budgets: required safety context for voluntary evictions.
- HPA: baseline control-loop family for CPU-driven scaling.
- Trimaran: real-load-aware scheduler plugin work; useful contrast because descheduling hot-node outcomes are not its initial goal.
- MEC DRL scheduling survey: validates the area but also shows it is crowded.
- Safe RL surveys: justify constrained criteria and state-wise constraints.

## Next Work

1. Run the implemented baseline profiles across the fixed seed set: `no_action`, `hpa_like`, `conservative_heuristic`, `oracle_predictor`.
2. Generate dissertation tables directly from JSON outputs.
3. Add action-aware predictor inputs and post-action error breakdowns.
4. Add explicit disruption budgets per time window.
5. Keep all writeups aligned with `artifacts/SUBMISSION_BUNDLE.md`, `artifacts/RESEARCH_SUMMARY.md`, and `artifacts/EVALUATION_VS_LITERATURE.md`.
