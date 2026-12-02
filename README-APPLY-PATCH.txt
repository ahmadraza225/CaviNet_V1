CaviNet Doctor Feedback Feature - Patch

Apply this patch to the existing CaviNet repository root (the folder containing backend/ and frontend/).

1. Extract this ZIP directly into the repository root and choose Replace/Overwrite for the matching files.
2. Open PowerShell in the repository root.
3. Run: docker compose up -d --build backend frontend worker
4. The backend Dockerfile runs `alembic upgrade head` when it starts. Confirm migration 0007 is applied with:
   docker compose logs --tail=100 backend
5. Open http://localhost:8080 and press Ctrl+F5.
6. Open a completed scan case. Below the AI result, use "Doctor's Clinical Assessment", enter feedback, and click "Save Feedback" / "Update Feedback".
7. Download the PDF. It should now contain a separate "Doctor's Clinical Assessment" section with reviewer and review date.

Safety:
- This patch does not include or change .env, model files, database files, Docker volumes, or existing patient/scan data.
- Do not run `docker compose down -v`, `docker volume prune`, or reset Docker data.
- The migration adds nullable columns only; existing cases remain intact.
