# NEXORA AI Service

The current runtime uses Python's standard-library `HTTPServer` and listens on port `8001`.

## Endpoints

- `GET /health`
- `POST /forecast`
- `POST /recommendations`
- `POST /anomalies`

### Sales anomaly request

```json
{
  "history": [
    {"date": "2026-12-01", "revenue": 1500},
    {"date": "2026-12-02", "revenue": 1800},
    {"date": "2026-12-03", "revenue": 1700},
    {"date": "2026-12-04", "revenue": 2100},
    {"date": "2026-12-05", "revenue": 2300}
  ]
}
```

At least five distinct dates are required. Duplicate dates are combined. The detector uses median absolute deviation (MAD), with a 50% median-deviation fallback when MAD is zero and the median is positive. A zero median is treated as an unavailable positive-sales baseline.

### Local tests

From this directory:

```powershell
python -m unittest discover -s tests -v
```

The PHP backend is responsible for authenticating the user, checking business membership, and supplying business-scoped sales history to the `/anomalies` endpoint. Do not send database credentials or unrestricted business context to this service.
