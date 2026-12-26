# HireHub on Render

[Open the Render deployment setup](https://render.com/deploy?repo=https://github.com/aryantawade123-sys/HireHub)

Review the free web service and free PostgreSQL database in the Blueprint before applying. If either free plan is unavailable, stop before selecting a paid plan. The setup URL opens the hosting dashboard. After the deployment completes, use the web service's public URL for HireHub. Check that `/backend/actuator/health` returns UP.

Caddy serves the React app and forwards requests under `/backend` to Spring Boot. Render supplies the database credentials, external URL and generated signing secret. Demo accounts are disabled. Create a separate account for each role and use its username to sign in.

This configuration is for a demo with synthetic data. The free database expires and local file uploads can disappear when the service restarts. Use persistent storage and database backups before collecting real resumes. Live AI and email verification need separate server credentials.
