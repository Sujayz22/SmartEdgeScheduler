# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-7-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-7-baseline` (baseline)
- Shared seed: `7`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.8168 | 9.5662 | 60.6607 | 78.177 | 59.8 | 0 | 0 | 4 | 98 | 9 |
| baseline | 8.2614 | 10.4375 | 57.3717 | 70.0735 | 39.8 | 0 | 0 | 9 | 95.5 | 20 |

## Delta Notes

- MAE delta (left - right): -0.4446
- RMSE delta (left - right): -0.8713
- Avg battery delta (left - right): 8.1035
- Min battery delta (left - right): 20
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -5
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -0.2108
- Post-action MAE delta (left - right): 0.3791
- Intervention cost delta (left - right): -11
- Disruption cost delta (left - right): -11

## Action Counts

- Left: {"IGNORE":191,"RESIZE":9,"MIGRATE":0}
- Right: {"IGNORE":180,"RESIZE":20,"MIGRATE":0}
