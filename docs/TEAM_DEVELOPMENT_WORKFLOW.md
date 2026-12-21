# NEXORA BI team integration workflow

## Branch model

- `main`: production; no direct pushes.
- `integration`: shared development branch; create it once from the current `main` commit.
- `feature/frontend`, `feature/backend`, `feature/ai`: each developer's assigned branch.

The `Feature branch integration PRs` workflow opens or reuses a pull request from the pushed feature branch into `integration`. It does not merge, force-push, rebase, or modify a developer's branch. A new push updates the existing pull request. GitHub reports merge conflicts; resolve them on the feature branch and push a new commit.

## One-time GitHub setup

1. Create `integration` from `main` in GitHub (Branches -> New branch). Do not create it from an unreviewed feature branch.
2. In Settings -> Rules -> Rulesets (or Branches), protect `main` and `integration`:
   - Require pull requests before merging.
   - Require at least one approving review for `integration` and the production review policy for `main`.
   - Require the `validate` job to pass.
   - Require branches to be up to date before merging where practical.
   - Block force pushes and branch deletion.
   - Restrict direct pushes to `main`.
3. In Settings -> Actions -> General, allow the repository `GITHUB_TOKEN` to create pull requests (Workflow permissions -> Read and write permissions; the workflow itself requests only the permissions it needs).
4. Register a persistent Linux x64 self-hosted GitHub Actions runner on the development Docker host. Add the custom label `nexora-dev`. Install Docker Engine and the Docker Compose plugin. Keep the runner online.
5. On that host, create the project checkout in the runner's stable workspace, create `.env` from `.env.dev.example`, and set unique development-only credentials. Do not commit `.env`.
6. Start the stack once with `docker compose -f compose.yaml -f compose.dev.yaml up -d --build`.

The deployment workflow runs only after a push to `integration`, after validation passes. It uses the self-hosted runner and runs `docker compose up -d --build`. It deliberately does not run `down -v`, `volume rm`, or database reset commands. The existing `mysql_data` named volume is retained. For an already-initialized volume, set `MYSQL_ROOT_PASSWORD` and `MYSQL_PASSWORD` in `.env` to the credentials that were used when that volume was first initialized; changing Compose environment values does not rotate MySQL users inside an existing data directory. Rotate credentials through an explicit SQL/admin operation, not by deleting the volume.

## Daily developer workflow

1. Work only in the assigned module and branch.
2. Pull the latest version of that same feature branch before starting work. Commit and push your own changes; do not copy files into another developer's module.
3. A push to `feature/frontend`, `feature/backend`, or `feature/ai` opens or updates a PR into `integration`.
4. Reviewers inspect the diff and CI checks. Merge only after approval. Resolve conflicts on the feature branch; never force-push.
5. A successful merge updates `integration`. The validation workflow runs; after it passes, the self-hosted runner refreshes the development Compose services.
6. The frontend is served at `http://localhost:5173`, PHP at `http://localhost:8000`, AI at `http://localhost:8001`, and MySQL is available on the host at port `3306`.

## Docker development behavior

Use both Compose files:

```bash
cp .env.dev.example .env
# Edit .env and replace both passwords with unique local values.
docker compose -f compose.yaml -f compose.dev.yaml up -d --build
```

- React/Vite uses a bind mount and Vite dev server, so frontend source changes hot-reload.
- PHP source is bind-mounted and served by PHP's development server; changed PHP files are loaded on subsequent requests.
- Python source is bind-mounted and Uvicorn runs with `--reload`.
- MySQL data remains in the existing `mysql_data` named volume.
- Services use the Compose network and stable service names (`frontend`, `backend`, `ai-service`, `mysql`).
- The browser uses published host URLs from `.env`; containers can reach each other by service name.

Do not run `docker compose down -v` for routine updates. To stop without deleting data, use `docker compose -f compose.yaml -f compose.dev.yaml down`.

## Current repository limitations to resolve before calling the platform integrated

- The uploaded repository has no `integration` branch yet; create it once as described above.
- The AI source modules were empty. This change adds only a FastAPI health endpoint so the container can start and report health. It does not implement forecasts, recommendations, anomaly detection, or assistant responses.
- The current frontend endpoint map contains `null` paths and mock mode defaults to `true`. Keep `VITE_USE_MOCKS=true` until each API contract is agreed, implemented, and tested. Set it to `false` only when the frontend's real API endpoints are ready.
- The existing PHP database connection currently contains literal connection settings (`smart_business`, `smart_user`, and the existing application password) rather than reading the environment variables passed by Compose. Until the backend owner wires the variables into the existing configuration, the MySQL app credentials in `.env` must match those hardcoded PHP settings or database requests will fail. The backend owner must safely wire those variables into the existing configuration before credentials can be rotated through `.env`; do not assume the Compose variables are already consumed.
- The current GitHub repository branch references show `feature/frontend`, `feature/backend`, and `feature/ai`, but the checked-out local `feature/frontend` branch is not a clean tracking copy of its remote branch. Do not push the uploaded working tree as-is. Preserve and review its uncommitted changes separately.
- `compose.dev.yaml` is a development override, not a production deployment definition. Production should use reviewed images, production-grade PHP serving, restricted network exposure, managed secrets, and no bind mounts or hot reload.

## Rollback

To roll back an integration, revert the offending merge commit on `integration` through a reviewed pull request. The deployment workflow will refresh the services from the reverted commit. Do not reset shared branches or delete database volumes. Database migrations must be backward-compatible and separately reviewed before they are applied.
