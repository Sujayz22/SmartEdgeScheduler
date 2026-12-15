# Literature Search Protocol and Evidence Map

## Scope and status

This is a structured rapid scoping search to improve task-aligned positioning for *Self Adaptive Container Resource Scheduler for Kubernetes Edge Nodes*. It is not a systematic review: the web indexes are not exhaustive bibliographic databases, result ranking and coverage are unstable, no deduplicated export with screening counts was retained, and no second reviewer independently screened records. Therefore it supports cautious positioning, not a claim of exhaustive coverage or novelty.

Search date: 2026-12-07. Publication window emphasized: 2020–2026, with foundational Kubernetes documentation and constrained-RL work retained when directly relevant.

## Sources and queries

Searches used general web indexing with domain restrictions for IEEE Xplore, ACM Digital Library, SpringerLink, ScienceDirect, MDPI, and arXiv. Queries were run in English. Search strings included:

- `Kubernetes edge computing scheduler reinforcement learning resource management evaluation testbed trace 2023 2024 2025`
- `Kubernetes edge scheduling workload prediction resource allocation CPU utilization paper`
- `Kubernetes descheduler edge workload migration scheduling policy evaluation paper`
- `closed-loop action-aware time series forecasting intervention policy counterfactual evaluation systems paper`
- `Kubernetes edge scheduler resource management reinforcement learning` (IEEE Xplore)
- `Kubernetes edge scheduling autoscaling workload prediction` (ACM)
- `Kubernetes edge descheduling resource allocation evaluation` (SpringerLink)
- `Kubernetes simulator scheduler validation trace workload edge` (arXiv)
- `Kubernetes edge cloud scheduling workload prediction descheduling` (ACM)
- `Kubernetes edge scheduling simulation resource management` (SpringerLink)
- `Kubernetes edge scheduling workload prediction descheduling resource management` (ScienceDirect)
- `Kubernetes edge scheduler reinforcement learning workload management simulation` (MDPI)

Searches targeted Kubernetes/edge scheduling and descheduling, workload prediction, simulator validation, and action-conditioned evaluation. Results were retained when the work presented a method or evaluation directly relevant to Kubernetes placement/rescheduling, edge resource scheduling, simulator fidelity, or intervention-aware evaluation. Surveys and primary papers were used for contextual coverage. Vendor/product pages, unrelated cloud-only allocation, and papers without enough accessible bibliographic or evaluation detail were excluded from the evidence map. Titles/abstracts and accessible full text were checked; this was not a reproducible database export and no numerical PRISMA flow counts are claimed.

## Representative evidence map

| Work | Problem/evidence | Relevance to this study | Boundary to preserve |
|---|---|---|---|
| K8sSim (Wen et al., 2023) | Kubernetes scheduling simulator evaluated against Alibaba cluster traces and real-cluster scheduling outcomes | Demonstrates that simulator ranking/fidelity should be validated, rather than inferred from seeded behavior | Different simulator and placement/task scheduling scope; it does not validate this simulator |
| EdgeTimer (Hao et al., INFOCOM 2024) | Multi-timescale DRL for edge scheduling with production-trace evaluation | Adjacent learning-based edge scheduling and workload evidence | Distinct objective, architecture, and evaluation setup |
| Kinitos (Tsokov et al., 2025) | Network-aware Kubernetes scheduling and descheduling; ARM64 testbed with node-movement patterns | Direct precedent for real-cluster edge descheduling and end-to-end latency outcomes | Network/mobility objective differs from this CPU forecast/controller package |
| EPRS (Tan et al., 2026) | Experience-prioritized RL scheduler; Raspberry Pi 5 Kubernetes edge cluster | Shows learning-based edge scheduling has physical testbed evaluation | Different state, algorithm and resource objective |
| KMPS (Huang et al., 2026) | Learning-based multi-cluster Kubernetes edge-cloud scheduling with trace-driven evaluation | Adjacent multi-cluster coordination | This paper does not compare directly against KMPS or claim superiority |
| CosmoSpan (Bregar and Juric, 2026) | Edge-cloud continuum scheduling/rescheduling; KWOK scale evaluation and a physical multi-cluster testbed | Very recent direct precedent for adaptive Kubernetes rescheduling with simulated and cluster evidence | Platform focus and workload requirements differ; reinforces that this paper's contribution must stay narrow |
| ActTime (Zhou et al., 2026 preprint) | Action-conditioned time-series world modeling; distinguishes forecast, intervention and decision evaluation | Motivates reporting errors after actions while identifying the need for counterfactual/action-conditioned modeling | This prototype records factual post-action error only |
| Alhakimi and Latip (2026) | Review of Kubernetes scheduler research from cloud to edge | Broad secondary context | Does not substitute for the present search protocol or validate completeness |

## Synthesis and claim boundary

The literature already includes Kubernetes edge schedulers and deschedulers, learning-based methods, physical edge testbeds, trace-driven work, and Kubernetes simulation validated against real-cluster behavior. Thus this paper should not claim to introduce Kubernetes edge scheduling, safe RL, a validated Kubernetes simulator, or superiority over published schedulers. Its defensible result is a within-model comparison of one predictor-controller package against selected baselines under saved exogenous traces, reporting forecast error alongside intervention and modeled-state costs. The current simulator lacks calibrated cluster/resource semantics, and the experiments do not establish external validity.

## Limitations and update path

Before making a novelty claim, repeat the search in bibliographic databases with exported records (e.g., IEEE Xplore, ACM Digital Library, Scopus or Web of Science), deduplicate records, screen titles/abstracts and full texts with a second reviewer, log exclusion reasons and counts, and publish the search export and coding sheet. Search coverage should be refreshed at submission. The evidence map is intentionally representative, not exhaustive.

## Sources checked

- Bregar and Juric, “Toward adaptive workload scheduling in Kubernetes across the edge-cloud continuum,” *Cluster Computing*, 2026, [doi:10.1007/s10586-026-06669-7](https://doi.org/10.1007/s10586-026-06669-7).
- Wen et al., “K8sSim: A Simulation Tool for Kubernetes Schedulers and Its Applications in Scheduling Algorithm Optimization,” *Micromachines*, 2023, [doi:10.3390/mi14030651](https://doi.org/10.3390/mi14030651).
- Tsokov et al., “Kinitos: Dynamic network-aware scheduling and descheduling in Kubernetes clusters with mobile nodes,” *Journal of Network and Computer Applications*, 2025, [doi:10.1016/j.jnca.2025.104157](https://doi.org/10.1016/j.jnca.2025.104157).
- Tan et al., “EPRS: Experience-Prioritized Reinforcement Scheduler in Edge Clusters,” *Sensors*, 2026, [doi:10.3390/s26041168](https://doi.org/10.3390/s26041168).
- Huang et al., “KMPS: A Reinforcement Learning Scheduler for Kubernetes Edge-Cloud Systems,” *IEEE Internet of Things Journal*, 2026, [doi:10.1109/JIOT.2026.3658608](https://doi.org/10.1109/JIOT.2026.3658608).
- Hao et al., “EdgeTimer: Adaptive Multi-Timescale Scheduling in Mobile Edge Computing with Deep Reinforcement Learning,” IEEE INFOCOM, 2024, [doi:10.1109/INFOCOM52122.2024.10621305](https://doi.org/10.1109/INFOCOM52122.2024.10621305).
- Zhou et al., “ActTime: Action-Conditioned World Modeling for Time Series,” arXiv preprint, 2026, [arXiv:2610.25764](https://arxiv.org/abs/2610.25764).
- Alhakimi and Latip, “Enhancing the Kubernetes Scheduler: A State-of-the-Art Review from Cloud to Edge,” *Computers*, 2026, [doi:10.3390/computers15070458](https://doi.org/10.3390/computers15070458).
