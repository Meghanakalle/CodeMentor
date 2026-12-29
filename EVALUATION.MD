# Evaluation & QA Summary

## Verified Scenarios

| Area | Check Performed | Result | Notes |
| --- | --- | --- | --- |
| Persistence | Django ORM query against AWS RDS (`team-2`) | Pass | 7 sessions (4 Python, 3 JavaScript), 12 practice questions |
| UI Fallback | Render sessions lacking `summary` key | Pass | Falls back to `concept` and error details |
| Navigation | Open session → **Back to History** → reopen / hard refresh | Pass | Preserves session flow without losing state |
| Practice Flow | Generate practice questions & guard missing IDs | Pass | Prevents `/api/sessions/undefined/practice/` 404s |
| Input Validation | Empty/whitespace submissions & malformed inputs | Pass | Rejected cleanly without 500 crashes |
| XSS Safety | `<script>` and HTML strings in inputs | Pass | Rendered literally, not executed |
| LLM Reliability | Transient `502`/`503` responses under load | Observed | Surfaced as errors rather than crashing Django |
| DB Tooling | MySQL Workbench multi-statement script vs. ORM | Discrepancy noted | Workbench batch output showed `0 records` while ORM confirmed rows |

## Known Limitations & Risks
- **API Key Exposure:** Any key previously printed in terminal logs must be revoked and rotated in Google AI Studio before final submission.
- **Transient Upstream Errors:** Gemini can still return temporary `429`/`502`/`503` errors without a retry/backoff wrapper.
- **Demo Data Hygiene:** Synthetic QA sessions created during testing may remain in `team-2` unless cleaned up before presenting.

## Recommended Next Checks
1. Rotate `GEMINI_API_KEY` and verify `git status` excludes `backend/.env`.
2. Re-run `python .\scripts\audit_rds.py` after any cleanup or final demo pass.
3. Smoke-test one full **Submit → Reveal Hints/Correction → Helpful → Practice → History** loop.