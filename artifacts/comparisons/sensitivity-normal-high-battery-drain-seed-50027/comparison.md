# Variant Comparison

- Left run: `sensitivity-normal-high-battery-drain-seed-50027-main` (main)
- Right run: `sensitivity-normal-high-battery-drain-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 8.0168 | 10.1264 | 60.2207 | 67.903 | 40.7 | 0 | 0 | 1 | 99.5 | 6 |
| baseline | 8.3838 | 10.5344 | 56.4124 | 59.0185 | 18.4 | 7 | 0 | 9 | 88.5 | 19 |

## Delta Notes

- MAE delta (left - right): -0.367
- RMSE delta (left - right): -0.408
- Avg battery delta (left - right): 8.8845
- Min battery delta (left - right): 22.3
- Battery critical ticks delta (left - right): -7
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -8
- Safety score delta (left - right): 11
- Normal-period MAE delta (left - right): -0.4327
- Post-action MAE delta (left - right): 1.6792
- Intervention cost delta (left - right): -13
- Disruption cost delta (left - right): -13

## Action Counts

- Left: {"IGNORE":194,"RESIZE":6,"MIGRATE":0}
- Right: {"IGNORE":181,"RESIZE":19,"MIGRATE":0}
