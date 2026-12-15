# Simulator Assumption Sensitivity

Paired main-vs-baseline replay on identical saved exogenous traces; 200 ticks; selected hand-specified action and battery assumptions.

Seeds: 50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031. Positive paired MAE improvement favors the learned configuration. Ties are excluded from the exact sign test.

| Profile | Assumption | MAE improvement (95% paired-t CI) | Wins/Losses/Ties | Exact sign p | Intervention cost (learned/baseline) | Disruption cost (learned/baseline) | Battery-critical ticks (learned/baseline) | Depletion ticks (learned/baseline) | Thermal-violation ticks (learned/baseline) | Safety score (learned/baseline) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| normal | weak-actions | 0.8107 [0.6641, 0.9573] | 10/0/0 | 0.001953 | 6.4 / 22.1 | 6.8 / 22.5 | 0 / 0 | 0 / 0 | 0 / 0 | 99.05 / 96.45 |
| normal | base-effects | 1.118 [0.7656, 1.4703] | 10/0/0 | 0.001953 | 5.5 / 16.9 | 5.9 / 17.1 | 0 / 0 | 0 / 0 | 0 / 0 | 99.2 / 96.95 |
| normal | costly-actions | 1.118 [0.7656, 1.4703] | 10/0/0 | 0.001953 | 5.5 / 16.9 | 5.9 / 17.1 | 0 / 0.1 | 0 / 0 | 0 / 0 | 99.2 / 96.85 |
| normal | high-battery-drain | 1.118 [0.7656, 1.4703] | 10/0/0 | 0.001953 | 5.5 / 16.9 | 5.9 / 17.1 | 0 / 1.3 | 0 / 0 | 0 / 0 | 99.2 / 95.65 |
| migration_stress | weak-actions | 4.8863 [4.5249, 5.2477] | 10/0/0 | 0.001953 | 38.5 / 36.8 | 59.1 / 49.2 | 80.7 / 90.7 | 0 / 0 | 0.9 / 0 | 17.25 / 7.5 |
| migration_stress | base-effects | 3.3743 [3.0794, 3.6692] | 10/0/0 | 0.001953 | 34.6 / 34.6 | 52.2 / 42.6 | 6.5 / 29.8 | 0 / 0 | 0 / 0 | 92.65 / 67.6 |
| migration_stress | costly-actions | 4.2582 [3.9238, 4.5927] | 10/0/0 | 0.001953 | 25.9 / 24.9 | 37.9 / 30.7 | 61.9 / 83.3 | 0 / 0 | 0 / 0 | 37.25 / 14.75 |
| migration_stress | high-battery-drain | 3.9635 [3.6537, 4.2733] | 10/0/0 | 0.001953 | 27 / 27.6 | 39.8 / 34.2 | 52.6 / 67.1 | 0 / 1.4 | 0 / 0 | 46.6 / 23.9 |

These checks perturb a hand-specified simulator; they are not parameter calibration or real-cluster validation. They are exploratory sensitivity rows, not independent confirmatory tests. Temperature dynamics remain at the base setting.
