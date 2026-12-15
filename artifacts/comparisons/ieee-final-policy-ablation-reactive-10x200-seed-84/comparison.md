# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-84-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-84-predictor_only` (predictor-only)
- Shared seed: `84`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.7707 | 8.5224 | 61.7122 | 83.6725 | 69.3 | 0 | 0 | 0 | 100 | 3 |
| predictor-only | 7.9725 | 10.0717 | 57.2179 | 71.1115 | 44.7 | 0 | 0 | 9 | 95.5 | 18 |

## Delta Notes

- MAE delta (left - right): -1.2018
- RMSE delta (left - right): -1.5493
- Avg battery delta (left - right): 12.561
- Min battery delta (left - right): 24.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -9
- Safety score delta (left - right): 4.5
- Normal-period MAE delta (left - right): -0.866
- Post-action MAE delta (left - right): -1.5956
- Intervention cost delta (left - right): -15
- Disruption cost delta (left - right): -15

## Action Counts

- Left: {"IGNORE":197,"RESIZE":3,"MIGRATE":0}
- Right: {"IGNORE":182,"RESIZE":18,"MIGRATE":0}
