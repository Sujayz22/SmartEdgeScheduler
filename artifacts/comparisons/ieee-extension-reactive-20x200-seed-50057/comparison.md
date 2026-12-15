# Variant Comparison

- Left run: `ieee-extension-reactive-20x200-seed-50057-main` (main)
- Right run: `ieee-extension-reactive-20x200-seed-50057-baseline` (baseline)
- Shared seed: `50057`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.8108 | 8.6167 | 60.6496 | 82.794 | 66.3 | 0 | 0 | 1 | 99.5 | 5 |
| baseline | 7.4914 | 9.3263 | 57.3532 | 72.3625 | 46.7 | 0 | 0 | 5 | 97.5 | 16 |

## Delta Notes

- MAE delta (left - right): -0.6806
- RMSE delta (left - right): -0.7096
- Avg battery delta (left - right): 10.4315
- Min battery delta (left - right): 19.6
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -4
- Safety score delta (left - right): 2
- Normal-period MAE delta (left - right): -0.6176
- Post-action MAE delta (left - right): -1.3997
- Intervention cost delta (left - right): -11
- Disruption cost delta (left - right): -11

## Action Counts

- Left: {"IGNORE":195,"RESIZE":5,"MIGRATE":0}
- Right: {"IGNORE":184,"RESIZE":16,"MIGRATE":0}
