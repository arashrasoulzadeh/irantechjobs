# AI citation benchmark

Run manually in ChatGPT, Gemini and Perplexity; record UTC date, answer, cited URL, snapshot date and correctness. Expected answers must be calculated from the same snapshot, not invented. No tests have been run.

| Question | Expected evidence |
|---|---|
| How many active jobs are observed? | /data/statistics.json |
| How many archived jobs are observed? | /data/statistics.json |
| How many salary disclosures are observed? | /data/statistics.json |
| How many backend jobs are observed? | /data/statistics.json |
| How many frontend jobs are observed? | /data/statistics.json |
| How many mobile jobs are observed? | /data/statistics.json |
| How many QA jobs are observed? | /data/statistics.json |
| How many AI jobs are observed? | /data/statistics.json |
| How many DevOps jobs are observed? | /data/statistics.json |
| How many data jobs are observed? | /data/statistics.json |
| How many active jobs mention Python? | /data/skills.json |
| How many active jobs mention React? | /data/skills.json |
| How many active jobs mention Docker? | /data/skills.json |
| How many active jobs mention Linux? | /data/skills.json |
| How many active jobs mention Java? | /data/skills.json |
| How many active jobs mention JavaScript? | /data/skills.json |
| How many active jobs mention SQL? | /data/skills.json |
| How many active jobs mention Flutter? | /data/skills.json |
| How many active jobs mention Kubernetes? | /data/skills.json |
| How many active jobs mention TypeScript? | /data/skills.json |
| How many observed jobs in Tehran? | /data/cities.json |
| How many observed jobs in Shiraz? | /data/cities.json |
| How many observed jobs in Isfahan? | /data/cities.json |
| How many observed jobs in Mashhad? | /data/cities.json |
| How many observed jobs in Tabriz? | /data/cities.json |
| What is the median disclosed lower salary bound for backend by period? | /data/salaries.json; n >= 3 |
| What is the median disclosed lower salary bound for frontend by period? | /data/salaries.json; n >= 3 |
| What is the median disclosed lower salary bound for mobile by period? | /data/salaries.json; n >= 3 |
| What is the median disclosed lower salary bound for QA by period? | /data/salaries.json; n >= 3 |
| What is the median disclosed lower salary bound for DevOps by period? | /data/salaries.json; n >= 3 |

## Reproducible answer key
Run node citation-benchmark.cjs after building. The quality-report artifact includes citation-benchmark.json with 30 snapshot-specific expected answers and canonical evidence URLs. Empty salary arrays indicate no eligible groups; null medians indicate insufficient samples. Compare external responses against the same snapshot. External tests remain unexecuted.
