# Variant Comparison

- Left run: `ieee-final-reactive-10x200-seed-16381-main` (main)
- Right run: `ieee-final-reactive-10x200-seed-16381-baseline` (baseline)
- Shared seed: `16381`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.6265 | 9.1613 | 60.5335 | 82.077 | 65.3 | 0 | 0 | 1 | 99.5 | 6 |
| baseline | 8.7766 | 10.9088 | 57.5615 | 74.04 | 48.3 | 0 | 0 | 7 | 96.5 | 16 |

## Delta Notes

- MAE delta (left - right): -1.1501
- RMSE delta (left - right): -1.7475
- Avg battery delta (left - right): 8.037
- Min battery delta (left - right): 17
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -6
- Safety score delta (left - right): 3
- Normal-period MAE delta (left - right): -0.4326
- Post-action MAE delta (left - right): -1.7699
- Intervention cost delta (left - right): -10
- Disruption cost delta (left - right): -10

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":184,"RESIZE":16,"MIGRATE":0}
