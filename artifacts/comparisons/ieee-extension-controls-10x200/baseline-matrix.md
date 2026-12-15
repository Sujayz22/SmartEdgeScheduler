# Baseline Matrix

- Matrix label: `ieee-extension-controls-10x200`
- Left variant: `main`
- Right variants: `hpa_like, no_action`
- Seeds: `50001, 50003, 50007, 50011, 50013, 50017, 50021, 50023, 50027, 50031`
- Tick budget: `200`
- Tick interval: `0 ms`

Negative MAE/RMSE/cost deltas favor the left variant. Positive safety-score delta favors the left variant.

| Right Variant | Report | MAE Delta | RMSE Delta | Cost Delta | Safety Delta | False Intervention Delta |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| hpa_like | [aggregate.md](../ieee-extension-controls-10x200-main-vs-hpa_like/aggregate.md) | -0.974 | -1.168 | -7.2 | -0.8 | 1.6 |
| no_action | [aggregate.md](../ieee-extension-controls-10x200-main-vs-no_action/aggregate.md) | -1.1404 | -1.3279 | 4.9 | -0.8 | 1.6 |
