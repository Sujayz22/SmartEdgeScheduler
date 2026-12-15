# Paired-Seed Inference

- Comparison: `ieee-final-policy-ablation-reactive-10x200`
- Paired seeds: 10
- Mean MAE improvement (right minus left): 0.4369 pp
- Paired SD: 0.4291 pp
- Paired-t 95% CI: [0.1300, 0.7439] pp
- Exact two-sided sign test: p = 0.021484 (9 left wins, 1 right wins, 0 ties)
- Post-action observations: 189 left, 528 right

The interval uses run-level MAE differences and a Student-t critical value with 9 degrees of freedom. The sign test is exact conditional on non-tied pairs. The post-action denominators are tick observations pooled across runs; post-action MAE remains the mean of per-run summaries.

| Seed | Left MAE | Right MAE | Improvement | Left post-action n | Right post-action n |
|---:|---:|---:|---:|---:|---:|
| 7 | 7.8168 | 8.0195 | 0.2027 | 27 | 60 |
| 21 | 7.2191 | 7.2518 | 0.0327 | 12 | 54 |
| 42 | 6.9810 | 7.1809 | 0.1999 | 24 | 54 |
| 84 | 6.7707 | 7.9725 | 1.2018 | 9 | 54 |
| 1337 | 7.1325 | 7.0942 | -0.0383 | 24 | 54 |
| 2027 | 6.7391 | 7.2122 | 0.4731 | 18 | 48 |
| 4099 | 6.7234 | 7.7898 | 1.0664 | 12 | 48 |
| 8191 | 7.6093 | 8.1655 | 0.5562 | 27 | 51 |
| 16381 | 7.6265 | 8.2286 | 0.6021 | 18 | 51 |
| 32749 | 7.4754 | 7.5480 | 0.0726 | 18 | 54 |
