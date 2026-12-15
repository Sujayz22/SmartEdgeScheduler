# Paired-Seed Inference

- Comparison: `ieee-final-reactive-10x200`
- Paired seeds: 10
- Mean MAE improvement (right minus left): 1.1116 pp
- Paired SD: 0.4170 pp
- Paired-t 95% CI: [0.8133, 1.4099] pp
- Exact two-sided sign test: p = 0.001953 (10 left wins, 0 right wins, 0 ties)
- Post-action observations: 189 left, 516 right

The interval uses run-level MAE differences and a Student-t critical value with 9 degrees of freedom. The sign test is exact conditional on non-tied pairs. The post-action denominators are tick observations pooled across runs; post-action MAE remains the mean of per-run summaries.

| Seed | Left MAE | Right MAE | Improvement | Left post-action n | Right post-action n |
|---:|---:|---:|---:|---:|---:|
| 7 | 7.8168 | 8.2614 | 0.4446 | 27 | 60 |
| 21 | 7.2191 | 8.6436 | 1.4245 | 12 | 54 |
| 42 | 6.9810 | 8.0091 | 1.0281 | 24 | 54 |
| 84 | 6.7707 | 8.2034 | 1.4327 | 9 | 51 |
| 1337 | 7.1325 | 8.2170 | 1.0845 | 24 | 51 |
| 2027 | 6.7391 | 8.1524 | 1.4133 | 18 | 48 |
| 4099 | 6.7234 | 8.4786 | 1.7552 | 12 | 48 |
| 8191 | 7.6093 | 8.4621 | 0.8528 | 27 | 48 |
| 16381 | 7.6265 | 8.7766 | 1.1501 | 18 | 48 |
| 32749 | 7.4754 | 8.0057 | 0.5303 | 18 | 54 |
