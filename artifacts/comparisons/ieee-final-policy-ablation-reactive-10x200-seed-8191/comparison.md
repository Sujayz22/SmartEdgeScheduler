# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-8191-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-8191-predictor_only` (predictor-only)
- Shared seed: `8191`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.6093 | 9.9597 | 60.0063 | 77.8975 | 57.1 | 0 | 0 | 2 | 99 | 11 |
| predictor-only | 8.1655 | 10.3056 | 57.8854 | 71.5165 | 45.2 | 0 | 0 | 5 | 97.5 | 17 |

## Delta Notes

- MAE delta (left - right): -0.5562
- RMSE delta (left - right): -0.3459
- Avg battery delta (left - right): 6.381
- Min battery delta (left - right): 11.9
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 1.5
- Normal-period MAE delta (left - right): -0.429
- Post-action MAE delta (left - right): 1.0558
- Intervention cost delta (left - right): -6
- Disruption cost delta (left - right): -4

## Action Counts

- Left: {"IGNORE":191,"RESIZE":8,"MIGRATE":1}
- Right: {"IGNORE":183,"RESIZE":17,"MIGRATE":0}
