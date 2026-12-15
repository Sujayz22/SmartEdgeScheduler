# Paired-Seed Inference

- Comparison: `ieee-final-migration-stress-5x200`
- Paired seeds: 5
- Mean MAE improvement (right minus left): 3.5059 pp
- Paired SD: 0.2948 pp
- Paired-t 95% CI: [3.1398, 3.8720] pp
- Exact two-sided sign test: p = 0.062500 (5 left wins, 0 right wins, 0 ties)
- Post-action observations: 270 left, 402 right

The interval uses run-level MAE differences and a Student-t critical value with 4 degrees of freedom. The sign test is exact conditional on non-tied pairs. The post-action denominators are tick observations pooled across runs; post-action MAE remains the mean of per-run summaries.

| Seed | Left MAE | Right MAE | Improvement | Left post-action n | Right post-action n |
|---:|---:|---:|---:|---:|---:|
| 7 | 9.5222 | 13.1585 | 3.6363 | 60 | 78 |
| 21 | 9.7346 | 12.9519 | 3.2173 | 54 | 81 |
| 42 | 10.1246 | 13.3963 | 3.2717 | 60 | 78 |
| 84 | 9.5298 | 12.9914 | 3.4616 | 48 | 78 |
| 1337 | 9.8359 | 13.7784 | 3.9425 | 48 | 87 |
