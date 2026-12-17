# Automated Test Report

**Status:** Passed  
**Test runner:** Jest + Supertest  
**Command:** `npm test`  
**Test suites:** 1 passed  
**Tests:** 12 passed, 0 failed  
**Snapshots:** 0  

| Test | Result |
|---|---|
| Serves the frontend from the API origin | Passed |
| Retrieves internship records from SQLite | Passed |
| Supports searching, filtering, pagination, and complete filter options | Passed |
| Returns an empty list when there are no internships | Passed |
| Submits a valid application and returns only public receipt data | Passed |
| Rejects an invalid email address | Passed |
| Rejects missing required fields | Passed |
| Rejects invalid phone numbers | Passed |
| Returns not found for a non-existent internship ID | Passed |
| Handles database errors without exposing internal details | Passed |
| Applies API rate limits | Passed |
| Sets secure HTTP headers | Passed |

This report reflects the local run performed while preparing this project. Re-run `npm test` after making changes; `npm run test:report` also creates a machine-readable Jest report.
