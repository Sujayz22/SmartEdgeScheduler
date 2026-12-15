# Variant Comparison

- Left run: `sensitivity-migration_stress-costly-actions-seed-50027-main` (main)
- Right run: `sensitivity-migration_stress-costly-actions-seed-50027-baseline` (baseline)
- Shared seed: `50027`
- Shared tick budget: `200`

## Summary Table

| Variant | MAE | RMSE | Avg CPU | Avg Battery | Min Battery | Battery Critical Ticks | Thermal Violations | False Interventions | Safety Score | Intervention Cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| main | 10.5394 | 13.705 | 64.5158 | 45.4735 | 10 | 54 | 0 | 1 | 45.5 | 26 |
| baseline | 14.544 | 17.8769 | 64.399 | 41.7325 | 9.7 | 76 | 0 | 0 | 24 | 24 |

## Delta Notes

- MAE delta (left - right): -4.0046
- RMSE delta (left - right): -4.1719
- Avg battery delta (left - right): 3.741
- Min battery delta (left - right): 0.3
- Battery critical ticks delta (left - right): -22
- Thermal violation ticks delta (left - right): 0
- False intervention delta (left - right): 1
- Safety score delta (left - right): 21.5
- Normal-period MAE delta (left - right): -4.7053
- Post-action MAE delta (left - right): -2.2928
- Intervention cost delta (left - right): 2
- Disruption cost delta (left - right): 10

## Action Counts

- Left: {"IGNORE":186,"RESIZE":8,"MIGRATE":6}
- Right: {"IGNORE":180,"RESIZE":18,"MIGRATE":2}
