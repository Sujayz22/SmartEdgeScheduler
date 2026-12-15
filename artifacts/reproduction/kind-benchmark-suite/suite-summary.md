# Four-Node Kind Matched Benchmark Suite

Cluster: Kind `smartedge-placement` (Kubernetes v1.37.0, 1 control-plane + 3 workers on Windows/WSL2 host). Trials per policy: 3; duration per trial: 45s.

| Scenario | Policy | Full p95 (ms) | Post-Adapt p50 (ms) | Post-Adapt p95 (ms) | Post-Adapt p99 (ms) | Post-Adapt SLO Viol. | Err Rate | Resizes | Migrations |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| cpu_burst_resize | default | 479.695 +/- 0.354 | 180.803 | 450.429 +/- 50.119 | 564.438 | 0.837 | 0 | 0 | 0 |
| cpu_burst_resize | static_greedy | 471.114 +/- 7.379 | 171.339 | 468.394 +/- 16.534 | 549.587 | 0.767 | 0 | 0 | 0 |
| cpu_burst_resize | smartedge | 225.295 +/- 17.415 | 57.486 | 182.86 +/- 4.946 | 235.653 | 0.35 | 0 | 18 | 0 |
| latency_asymmetry_reschedule | default | 146.657 +/- 0.321 | 124.796 | 146.969 +/- 1.297 | 157.652 | 0.522 | 0 | 0 | 0 |
| latency_asymmetry_reschedule | static_greedy | 92.221 +/- 0.441 | 64.634 | 81.678 +/- 1.731 | 106.581 | 0.063 | 0 | 0 | 3 |
| latency_asymmetry_reschedule | smartedge | 119.858 +/- 14.933 | 64.67 | 84.642 +/- 2.836 | 108.68 | 0.079 | 0 | 0 | 3 |
