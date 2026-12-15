# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-2027-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-2027-baseline` (baseline)
- Shared seed: `2027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.7391 | 8.4102 | 61.0466 | 83.186 | 64.2 | 0 | 0 | 3 | 98.5 | 6 |
| baseline | 8.1524 | 9.6066 | 58.0466 | 71.235 | 45.7 | 0 | 0 | 7 | 96.5 | 16 |

## Delta Notes

- MAE delta (left - right): -1.4133
- RMSE delta (left - right): -1.1964
- Avg battery delta (left - right): 11.951
- Min battery delta (left - right): 18.5
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -1.4709
- Post-action MAE delta (left - right): 0.0946
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":184,"RESIZE":16,"MIGRATE":0}
