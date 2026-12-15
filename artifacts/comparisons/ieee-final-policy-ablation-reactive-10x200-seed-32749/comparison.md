# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-32749-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-32749-predictor_only` (predictor-only)
- Shared seed: `32749`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.4754 | 9.0856 | 61.1876 | 79.4935 | 64.7 | 0 | 0 | 3 | 98.5 | 6 |
| predictor-only | 7.548 | 9.4568 | 57.5976 | 69.9865 | 43.1 | 0 | 0 | 8 | 96 | 18 |

## Delta Notes

- MAE delta (left - right): -0.0726
- RMSE delta (left - right): -0.3712
- Avg battery delta (left - right): 9.507
- Min battery delta (left - right): 21.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -0.4857
- Post-action MAE delta (left - right): 2.7746
- Intervention cost delta (left - right): -12
- Disruption cost delta (left - right): -12

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
