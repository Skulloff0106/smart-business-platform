# NEXORA Business Assistant fix

This patch is based on the uploaded NEXORA source archive.

## Files
- `frontend/src/api/services.js` — replaces the deliberate placeholder with a POST to the authenticated, business-scoped PHP endpoint `/api/businesses/{businessId}/assistant/query`.
- `compose.yaml` — loads `ai-service/.env` into the AI container so `NVIDIA_API_KEY` and `NVIDIA_MODEL` are available to `app.nexora_provider`.

## Before applying
1. Ensure `ai-service/.env` exists locally and contains `NVIDIA_API_KEY` and optionally `NVIDIA_MODEL`.
2. Do not commit or share `ai-service/.env`. If the key in the uploaded source ZIP is a real key, revoke/rotate it with NVIDIA and update the local file.
3. Confirm the root `.env` sets `VITE_USE_MOCKS=false`.

## Apply
From the project root, extract this patch to a folder named `nexora-assistant-patch`, then run:

```powershell
Copy-Item .\nexora-assistant-patch\frontend\src\api\services.js .\frontend\src\api\services.js -Force
Copy-Item .\nexora-assistant-patch\compose.yaml .\compose.yaml -Force
docker compose up -d --build backend frontend
docker compose up -d ai-service
```

No database migration is required. The existing `AssistantController.php` and `routes/assistant.php` already implement the authenticated business-scoped endpoint and assemble context from the business database.

## Test
In NEXORA, open AI Insights and ask: `Which products need restocking?`

The backend derives the product/stock context for the authenticated business and sends it to the AI service. If NVIDIA is unavailable or the key is missing, the endpoint returns an error rather than fabricating an answer.
