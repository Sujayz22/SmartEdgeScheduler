# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-8191-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-8191-baseline` (baseline)
- Shared seed: `8191`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.6093 | 9.9597 | 60.0063 | 77.8975 | 57.1 | 0 | 0 | 2 | 99 | 11 |
| baseline | 8.4621 | 10.4202 | 58.1854 | 72.7525 | 46.5 | 0 | 0 | 5 | 97.5 | 16 |

## Delta Notes

- MAE delta (left - right): -0.8528
- RMSE delta (left - right): -0.4605
- Avg battery delta (left - right): 5.145
- Min battery delta (left - right): 10.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -3
- Safety score delta (left - right): 1.5
- Normal-period MAE delta (left - right): -0.8444
- Post-action MAE delta (left - right): 0.9648
- Intervention cost delta (left - right): -5
- Disruption cost delta (left - right): -3

## Action Counts

- Left: {"IGNORE":191,"RESIZE":8,"MIGRATE":1}
- Right: {"IGNORE":184,"RESIZE":16,"MIGRATE":0}
