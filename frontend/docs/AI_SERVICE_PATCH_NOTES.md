# NEXORA AI service patch notes

## Implemented in this package

- Added robust daily sales anomaly detection in `ai-service/app/anomaly_detection.py`.
- Added `POST /anomalies` to the existing standard-library HTTP server without replacing `/forecast` or `/recommendations`.
- Added restricted development CORS support so the browser can call the existing AI recommendation endpoint from the configured local frontend origins.
- Added authenticated business-scoped `GET /api/businesses/{businessId}/analytics/anomalies` in PHP. The backend gathers up to 90 days of non-void invoice revenue and does not treat closed days as zero-sales anomalies.
- Added sales anomaly results to the frontend AI Insights page.
- Fixed the PHP dispatcher so the assistant route does not fall through into a false 404, and added a real 404 fallback for unmatched routes.
- Added `.env.example` with placeholders only.
- Updated both verification scripts to run the AI service unit-test suite.
- Removed the accidental terminal-diff artifact from the packaged project.

## Detection behaviour

- Requires at least five distinct recorded sales dates.
- Combines duplicate dates.
- Uses median absolute deviation (MAD) with a modified z-score threshold of 3.5.
- When MAD is zero and the median is positive, uses a 50% median-deviation fallback.
- When the median is zero, reports that there is no positive baseline instead of asserting anomalies.
- Flags revenue spikes and drops and includes a severity and score for review.

## Verification

- Python unit tests: 11 tests pass.
- PHP syntax checks: all three changed PHP files pass `php -l`.
- `frontend/src/api/services.js` passes `node --check`.

## Not included / still pending

The natural-language NVIDIA assistant is intentionally not marked complete. The supplied archive's `nvidia_assistant.py` imports several modules that are absent from the archive and also imports provider exception/functions from itself. No provider adapter or provider configuration is present in the supplied project files. The frontend assistant remains disabled rather than returning fabricated answers. Complete that integration only after choosing and configuring the provider implementation and restoring its required business-analysis modules.
