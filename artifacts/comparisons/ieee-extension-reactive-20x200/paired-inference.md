# Paired-Seed Inference

- Comparison: `ieee-extension-reactive-20x200`
- Paired seeds: 20
- Mean MAE improvement (right minus left): 1.1286 pp
- Paired SD: 0.4993 pp
- Paired-t 95% CI: [0.8949, 1.3624] pp
- Exact two-sided sign test: p = 0.000002 (20 left wins, 0 right wins, 0 ties)
- Post-action observations: 300 left, 1014 right

The interval uses run-level MAE differences and a Student-t critical value with 19 degrees of freedom. The sign test is exact conditional on non-tied pairs. The post-action denominators are tick observations pooled across runs; post-action MAE remains the mean of per-run summaries.

| Seed | Left MAE | Right MAE | Improvement | Left post-action n | Right post-action n |
|---:|---:|---:|---:|---:|---:|
| 50001 | 7.5897 | 8.5269 | 0.9372 | 21 | 60 |
| 50003 | 7.1198 | 8.0976 | 0.9778 | 18 | 48 |
| 50007 | 6.3674 | 7.3827 | 1.0153 | 15 | 45 |
| 50011 | 6.4809 | 8.4830 | 2.0021 | 6 | 54 |
| 50013 | 7.8848 | 8.7945 | 0.9097 | 15 | 51 |
| 50017 | 6.4688 | 7.7175 | 1.2487 | 3 | 42 |
| 50021 | 7.8788 | 8.4710 | 0.5922 | 30 | 51 |
| 50023 | 7.8154 | 9.5199 | 1.7045 | 15 | 51 |
| 50027 | 8.0168 | 8.3838 | 0.3670 | 18 | 57 |
| 50031 | 5.8914 | 7.3167 | 1.4253 | 12 | 42 |
| 50033 | 7.0070 | 7.7128 | 0.7058 | 15 | 54 |
| 50037 | 7.3469 | 8.1412 | 0.7943 | 21 | 54 |
| 50041 | 6.3890 | 8.7304 | 2.3414 | 9 | 54 |
| 50047 | 6.7334 | 7.8194 | 1.0860 | 3 | 45 |
| 50051 | 7.8499 | 8.3794 | 0.5295 | 24 | 57 |
| 50053 | 6.6761 | 8.0467 | 1.3706 | 9 | 51 |
| 50057 | 6.8108 | 7.4914 | 0.6806 | 15 | 48 |
| 50059 | 6.4723 | 7.9392 | 1.4669 | 12 | 48 |
| 50063 | 7.1807 | 8.2417 | 1.0610 | 27 | 51 |
| 50069 | 7.2351 | 8.5922 | 1.3571 | 12 | 51 |
