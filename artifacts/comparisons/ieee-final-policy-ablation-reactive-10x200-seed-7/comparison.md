# Variant Comparison

- Left run: `ieee-final-policy-ablation-reactive-10x200-seed-7-main` (main)
- Right run: `ieee-final-policy-ablation-reactive-10x200-seed-7-predictor_only` (predictor-only)
- Shared seed: `7`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.8168 | 9.5662 | 60.6607 | 78.177 | 59.8 | 0 | 0 | 4 | 98 | 9 |
| predictor-only | 8.0195 | 9.9179 | 57.3717 | 70.0635 | 39.8 | 0 | 0 | 8 | 96 | 20 |

## Delta Notes

- MAE delta (left - right): -0.2027
- RMSE delta (left - right): -0.3517
- Avg battery delta (left - right): 8.1135
- Min battery delta (left - right): 20
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -0.4071
- Post-action MAE delta (left - right): 1.6437
- Intervention cost delta (left - right): -11
- Disruption cost delta (left - right): -11

## Action Counts

- Left: {"IGNORE":191,"RESIZE":9,"MIGRATE":0}
- Right: {"IGNORE":180,"RESIZE":20,"MIGRATE":0}
