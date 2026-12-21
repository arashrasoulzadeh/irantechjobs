# Data API

Static GET endpoints under /data/: jobs.json, jobs.csv, companies.json, skills.json, cities.json, salaries.json, statistics.json, changelog.json. Aggregates use schemaVersion 1 and generatedAt; missing values are null or absent in legacy job records. Job IDs link to /jobs/{id}/. MCP stdio: search_jobs, get_job, job_stats, dataset_metadata, list_entities, salary_stats. No write operations. Static hosting does not provide server-side filtering or pagination.
