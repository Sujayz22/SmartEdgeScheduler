# Variant Comparison

- Left run: `sensitivity-normal-base-effects-seed-50001-main` (main)
- Right run: `sensitivity-normal-base-effects-seed-50001-baseline` (baseline)
- Shared seed: `50001`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 7.5897 | 9.4466 | 60.9867 | 78.1245 | 61.9 | 0 | 0 | 6 | 98.5 | 14 |
| baseline | 8.5269 | 10.7233 | 57.0872 | 68.0265 | 39.9 | 0 | 0 | 16 | 96 | 40 |

## Delta Notes

- MAE delta (left - right): -0.9372
- RMSE delta (left - right): -1.2767
- Avg battery delta (left - right): 10.098
- Min battery delta (left - right): 22
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -10
- Safety score delta (left - right): 2.5
- Normal-period MAE delta (left - right): -0.885
- Post-action MAE delta (left - right): 0.2099
- Intervention cost delta (left - right): -26
- Disruption cost delta (left - right): -26

## Action Counts

- Left: {"IGNORE":386,"RESIZE":14,"MIGRATE":0}
- Right: {"IGNORE":360,"RESIZE":40,"MIGRATE":0}
