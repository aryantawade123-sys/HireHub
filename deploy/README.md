# HireHub on Render

[Open the Render deployment setup](https://render.com/deploy?repo=https://github.com/aryantawade123-sys/HireHub)

Review the free web service and free PostgreSQL database in the Blueprint before applying. If either free plan is unavailable, stop before selecting a paid plan. The setup URL opens the hosting dashboard. After the deployment completes, use the web service's public URL for HireHub. Check that `/backend/actuator/health` returns UP.

Caddy serves the React app and forwards requests under `/backend` to Spring Boot. Render supplies the database credentials, external URL and generated signing secret.

## Before deploying this branch

1. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` under the Render web service's **Environment** settings. Use server secrets only. Never put them in Vite or Git. Existing Blueprints need these values entered manually.
2. Back up the database. Hibernate schema update adds a non-null `users.demo_account` flag defaulting to false. If schema update is disabled, apply `ALTER TABLE users ADD COLUMN IF NOT EXISTS demo_account boolean NOT NULL DEFAULT false;` before starting.
3. Check for existing accounts with the two demo names or emails. Startup stops on an unmanaged collision. Resolve ownership manually instead of overwriting a registered user.
4. Deploy the new commit. The startup script selects the prod profile. Missing credentials and conflicting local or s3 profiles stop startup. Check the health endpoint and try both sign-in buttons. Upload a synthetic file using an individual account and confirm it remains available after a redeploy. Existing local uploads are not migrated.
5. Run the demo browser regression test with Python Playwright and Chromium installed using `HIREHUB_TEST_URL=https://your-service.onrender.com python Frontend/JobPortalFront/tests/demo_login.py`.

The free database has a limited lifetime. Configure backups before accepting real candidate data. Live AI and email verification need separate credentials.
