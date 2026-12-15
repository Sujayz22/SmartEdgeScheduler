# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-16381-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-16381-predictor_only` (predictor-only)
- Shared seed: `16381`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.6265 | 9.1613 | 60.5335 | 82.077 | 65.3 | 0 | 0 | 1 | 99.5 | 6 |
| predictor-only | 8.2286 | 9.9012 | 57.2615 | 72.794 | 47 | 0 | 0 | 7 | 96.5 | 17 |

## Delta Notes

- MAE delta (left - right): -0.6021
- RMSE delta (left - right): -0.7399
- Avg battery delta (left - right): 9.283
- Min battery delta (left - right): 18.3
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -0.2323
- Post-action MAE delta (left - right): 0.0285
- Intervention cost delta (left - right): -11
- Disruption cost delta (left - right): -11

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
