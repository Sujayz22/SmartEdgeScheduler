# Variant Comparison

- Left run: `sensitivity-migration_stress-high-battery-drain-seed-50027-main` (main)
- Right run: `sensitivity-migration_stress-high-battery-drain-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.5255 | 13.801 | 63.8982 | 46.498 | 3.3 | 48 | 0 | 1 | 51.5 | 29 |
| baseline | 14.2994 | 17.5815 | 63.5771 | 43.708 | 2.5 | 63 | 0 | 0 | 37 | 27 |

## Delta Notes

- MAE delta (left - right): -3.7739
- RMSE delta (left - right): -3.7805
- Avg battery delta (left - right): 2.79
- Min battery delta (left - right): 0.8
- Battery critical ticks delta (left - right): -15
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 1
- Safety score delta (left - right): 14.5
- Normal-period MAE delta (left - right): -4.457
- Post-action MAE delta (left - right): -2.3077
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 12

## Action Counts

- Left: {"IGNORE":185,"RESIZE":8,"MIGRATE":7}
- Right: {"IGNORE":177,"RESIZE":21,"MIGRATE":2}
