CAVINET — PATIENT REGISTRATION, AUTO MR NUMBER, MANAGEMENT ROLE & ASSIGNMENT

This patch includes the previously supplied Doctor Assessment, CT Comparison and
Professional Gradient UI source changes, plus the new patient-management workflow.

FEATURES
- New Management role, created by an Administrator from Admin > Users.
- Management-only Patient Management screen for patient demographic data entry.
- Server-generated MR number in format MR-YYYYMMDD-XXXXXX; no manual MR entry.
- Management assigns each patient to an active Doctor and can reassign existing patients.
- Doctors see only patients assigned to their account. Demographic create/edit/delete is
  blocked for doctors; doctors retain CT upload, AI analysis review, comparison and feedback.
- Case and dashboard data are scoped to the signed-in doctor's assigned patients.
- Phone country selector supports Pakistan, US, UK, UAE, Saudi Arabia, Canada, Australia
  and India. National number digit lengths are validated on frontend and backend:
  PK 10, US 10, GB 10, AE 9, SA 9, CA 10, AU 9, IN 10.
- Stores country ISO and national phone digits separately.
- Alembic migration 0008 adds Management role and patient assignment/phone-country columns.

APPLY
1. Confirm your project backup is available.
2. Extract this ZIP.
3. Copy the backend and frontend folders into:
   D:\cavinet\CaviNet_V1
4. Choose Replace files when Windows asks.
5. In PowerShell:
   cd D:\cavinet\CaviNet_V1
   docker compose up -d --build backend frontend worker
6. Check:
   docker compose logs --tail=120 backend
   Confirm Alembic applies 0008_management_assignment.
7. Open http://localhost:8080 and press Ctrl+F5.

INITIAL SETUP
1. Sign in as Administrator.
2. Open Users and create a user with role Management and a temporary password.
3. Sign out and sign in as Management; change the temporary password.
4. In Patient Management, register a patient, select an active doctor and save.
5. Existing patient records will show Unassigned after migration. Assign each to a doctor.
6. Sign in as that doctor. The assigned patient will appear under Patients. The doctor uploads
   CT scans and adds clinical suggestions/feedback on the scan case page.

IMPORTANT
- Do NOT run docker compose down -v, docker volume rm, docker system prune or Docker reset.
- Do NOT delete PostgreSQL volumes or the models folder.
- Do NOT run fetch-model again; the trained model is already downloaded.
- Keep .env unchanged.
- Existing patients and scans are preserved. Existing patients are unassigned until Management
  assigns them. Doctors cannot see or upload scans for unassigned patients.

VALIDATION
Backend Python syntax compilation passed during preparation. A complete Docker build,
migration against your live PostgreSQL data, and end-to-end browser test were not run here.
Apply to the backed-up project and verify before clinical/research use. CaviNet remains a
decision-support research prototype, not a standalone diagnostic system.
