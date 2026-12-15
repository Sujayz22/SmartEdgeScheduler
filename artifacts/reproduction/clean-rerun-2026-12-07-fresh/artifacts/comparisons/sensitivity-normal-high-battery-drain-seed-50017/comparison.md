# Variant Comparison

- Left run: `sensitivity-normal-high-battery-drain-seed-50017-main` (main)
- Right run: `sensitivity-normal-high-battery-drain-seed-50017-baseline` (baseline)
- Shared seed: `50017`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 6.4688 | 8.0939 | 60.5033 | 74.0345 | 49.9 | 0 | 0 | 0 | 100 | 1 |
| baseline | 7.7175 | 9.5839 | 56.6834 | 63.6945 | 28.8 | 0 | 0 | 8 | 96 | 14 |

## Delta Notes

- MAE delta (left - right): -1.2487
- RMSE delta (left - right): -1.49
- Avg battery delta (left - right): 10.34
- Min battery delta (left - right): 21.1
- Battery critical ticks delta (left - right): 0
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): -8
- Safety score delta (left - right): 4
- Normal-period MAE delta (left - right): -0.9829
- Post-action MAE delta (left - right): -1.3584
- Intervention cost delta (left - right): -13
- Disruption cost delta (left - right): -13

## Action Counts

- Left: {"IGNORE":199,"RESIZE":1,"MIGRATE":0}
- Right: {"IGNORE":186,"RESIZE":14,"MIGRATE":0}
