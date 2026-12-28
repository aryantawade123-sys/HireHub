# 💼 HireHub

![CI](https://github.com/aryantawade123-sys/HireHub/actions/workflows/ci.yml/badge.svg)

A complete **full-stack job portal web application** built with **Java Spring Boot (Backend)** and **React + Vite (Frontend)**.  
It supports **secure authentication**, job browsing, filtering, saving, applying, and **role-based access** for job seekers and employers.  

This project is designed to provide a **real-world job marketplace experience** — from a job seeker discovering, applying, and tracking jobs,  
to an employer posting jobs, managing applicants, and making hiring decisions.  

## Quick links

- [Open HireHub](https://hirehub-aryan.onrender.com/) · [Browse jobs](https://hirehub-aryan.onrender.com/jobs)
- [HireHub on GitHub](https://github.com/aryantawade123-sys/HireHub)
- [Run HireHub locally](IMPLEMENTATION.md#run-locally)


## 📖 About the Project

This application simulates the core workflows of modern job platforms like LinkedIn or Indeed but built entirely from scratch.  
It includes **secure JWT authentication**, dynamic job listing, saving and applying features, applicant management, and a fully interactive dashboard for employers.  

The project required:  
- Building a **REST API** with authentication, file upload handling, and relational data modeling in the backend.  
- Designing and implementing a **responsive React UI** from scratch without pre-made templates.  
- Managing **real-time updates** (e.g., notifications, application status changes).
- Writing clean, maintainable code with modular architecture.

---
## 🛠️ Built With

### 🧠 Backend
- Java 17
- Spring Boot
- Spring Security with JWT + OAuth2
- Hibernate (JPA)
- PostgreSQL
- Cloudinary (cloud file storage)
- Docker & Docker Compose
- Lombok

For the full backend documentation and implementation details,  
please navigate to the [Backend README](./Backend/JobPortal/README.md).

### 🎨 Frontend
- React.js
- Vite
- Axios
- Formik
- Context API
- Tailwind CSS

### ☁️ Deployment

[HireHub](https://hirehub-aryan.onrender.com/) runs on **Render**. The [Render Blueprint](render.yaml) defines the Docker web service `hirehub-aryan` and the managed PostgreSQL database `hirehub-db`.

The [Docker build](deploy/Dockerfile) packages React and Spring Boot together. [Caddy](deploy/Caddyfile) serves the frontend and forwards requests under `/backend` to Spring Boot. Render checks service health at `/backend/actuator/health`.

---

## 🏗️ Architecture

```text
+-------------------+       HTTPS / JWT       +----------------------------------+
|   React 19 SPA    | ----------------------> |     Spring Boot 3.5 REST API     |
| (Vite + Tailwind) |                         |                                  |
+-------------------+                         |  - CorrelationIdFilter (MDC)     |
                                              |  - Bucket4j Rate Limiter (429)   |
                                              |  - JwtAuthFilter + Refresh Token |
                                              |  - @Cacheable / @CacheEvict      |
                                              |  - @Async ThreadPoolTaskExecutor |
                                              +---+------------+-------------+---+
                                                  |            |             |
                         +------------------------+            |             +-----------------------+
                         v                                     v                                     v
             +-----------------------+             +-----------------------+             +-----------------------+
             |     PostgreSQL 16     |             |        Redis 7        |             |   Storage Provider    |
             | (Indexed Entities &   |             | (Job Search & Detail  |             | - AWS S3 (profile s3) |
             |  Refresh Tokens)      |             |  Cache w/ Fallback)   |             | - Cloudinary (default)|
             +-----------------------+             +-----------------------+             | - Local Disk (local)  |
                                                                                         +-----------------------+
```

---

## 🚀 Local Setup & Environment Variables

1. **Start PostgreSQL and Redis via Docker Compose:**
   ```bash
   docker compose up -d
   ```
2. **Configure Backend Properties:**
   Copy `Backend/JobPortal/src/main/resources/application.properties.example` to `application.properties` and configure the environment variables:
   - **Database:** `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
   - **JWT & Refresh Tokens:** `JWT_SECRET`, `JWT_EXPIRATION`, `JWT_REFRESH_EXPIRATION`
   - **Redis Cache:** `CACHE_TYPE` (`redis` or `simple`), `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
   - **File Storage:** Default uses Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`). Activate Spring profile `s3` for AWS S3 (`AWS_S3_BUCKET`, `AWS_S3_REGION`, `AWS_S3_PRESIGN_MINUTES`) or `local` for local disk storage (`LOCAL_STORAGE_DIR`).
   - **Rate Limiting:** `auth.ratelimit.requests`, `ai.ratelimit.requests`, `jobs.ratelimit.requests`
   - **Email (SMTP):** `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `APP_EMAIL_FROM`
3. **Run the Backend:**
   ```bash
   cd Backend/JobPortal
   ./mvnw spring-boot:run
   ```

### Local development credentials only

The Render deployment disables these accounts. Register your own test account and use a fictional PDF resume. Uploaded files can disappear on restart.

`DataSeeder` populates 150 sample jobs across 15 demo employer accounts and a demo job seeker account when the database is empty (also available via **1-click Recruiter Quick Demo** buttons in the Sign In modals):
- **Demo Job Seeker:** `demo_seeker` (`seeker@hirehub.demo`) / `Demo@12345`
- **Demo Employer:** `demo_employer_1`..`demo_employer_15` (`employer1@hirehub.demo`) / `Demo@12345`

---

## ✨ Features

### 👤 Job Seeker
- **Public-First Landing & Job Discovery:** Wellfound-inspired landing page with quick search, dual role cards, and a live **Featured Open Roles** grid; browse, filter, and search jobs by title, location, work mode, and type without signing in.
- **Authentication & Seamless Sessions:** Secure sign up, sign in, 1-click **Recruiter Quick Demo**, and silent JWT refresh token rotation (`/auth/refresh`).
- **Job Details:** View full job descriptions, responsibilities, and required skills.
- **Job Saving:** Save and unsave jobs with instant visual feedback.
- **Applications:** Apply to jobs, answer optional screening questions, and upload a resume.
- **Tracking:** View saved jobs, applied jobs, and detailed application status.
- **Management:** Withdraw applications at any time.
- **Profile Editing:** Update profile picture, resume, username, email, etc.
- **Notifications:** Get notified when application status changes, and mark notifications as read.
- **Offer Simulator:** Compare two offers by recurring cash, first-year cash, estimated equity vesting, and user-entered benefits. Calculations stay in the browser and do not convert currencies.
- **ESOP Vesting Calculator:** Calculate vested and unvested share units from grant dates, cliff terms, duration, and monthly or quarterly schedules through the authenticated backend API.
- **Skill Pathways:** Explore curated prerequisite paths from resume-matched skills toward job skill gaps. The starter graph covers selected technology skills and clearly labels unmapped routes.

### 🧑‍💼 Employer
- **Authentication:** Sign up, sign in, and logout.
- **Job Posting:** Create and publish jobs with full details, responsibilities, skills, and optional screening questions.
- **Job Management:** Edit and delete posted jobs.
- **Applicant Management:** View applicants per job or across all jobs.
- **Decision Making:** Accept or reject applicants and notify them automatically.
- **Resume Review:** View resumes directly in-browser.
- **Dashboard:** View statistics for total jobs, applicants, accepted, rejected, and pending applications.
- **Repository Review:** Review public GitHub repository metadata, languages, README presence, and latest commit date without code execution or applicant ranking.
- **Compensation Benchmarks:** Compare active posted compensation ranges through a listing-derived API, with small-sample suppression.

---
## 🌟 Why This Project Stands Out

- **60+ unique UI screens** designed and implemented manually.
- **47 REST API endpoints** across 7 controllers, **13 PostgreSQL database tables** (8 JPA entities, 4 element collections, and 1 many-to-many join table), and **66 automated backend tests**.
- **Fully functional backend** with clean service-layer architecture and DTO separation (request/response).
- **Real database integration** (PostgreSQL) with optimized queries and entity relationships.
- **Cloud file storage** via Cloudinary for profile pictures and resume uploads.
- **Pagination** on all job listing endpoints for optimized performance and reduced server load.
- **Live hiring alerts** update the recruiter review queue when a candidate applies and notify candidates when their application status changes.
- **Mock interviews** use Anthropic when the server has an `ANTHROPIC_API_KEY`. Without a key, candidates can practice five guided questions based on the role and job description and review their answers.

Spring saves alerts in the database and sends them after commit through `GET /api/notifications/stream`. The browser uses a bearer token, reconnects automatically and reloads saved notifications on connection. Each tab has its own SSE connection. Live delivery currently assumes one application instance because the emitter registry is in memory.

To test both roles locally, install Python Playwright, Chromium and ReportLab. Run `HIREHUB_TEST_URL=http://localhost:5173 python tests/hiring_flow.py` from `Frontend/JobPortalFront` against a disposable local deployment with the API proxied at `/backend`, Cloudinary disabled and no Anthropic key. The test creates accounts, a job and an application.
- **Role-based access control** with @PreAuthorize annotations protecting every endpoint (JOB_SEEKER / EMPLOYER).
- **Global exception handling** ensuring consistent, proper error responses across the app.
- **Dockerized backend** for consistent and portable deployment.
- **CORS security** restricted to specific allowed origins only.
- **Responsive design** that adapts to all screen sizes including mobile.

---

## ⚡ Performance Benchmarks

Measured locally against `GET /jobs?page=0&size=10` with 150 seeded job postings (`spring.profiles.active=test`, H2 in-memory DB, `spring.cache.type=simple`, 1 cold request followed by 50 cached requests):

| Scenario | Metric | Measured Latency |
| :--- | :--- | :---: |
| **Cold DB Query** (1st uncached request) | Single request | **70.11 ms** |
| **Warm Cache** (50 subsequent requests) | Average | **7.34 ms** |
| **Warm Cache** (50 subsequent requests) | `p50` (Median) | **6.11 ms** |
| **Warm Cache** (50 subsequent requests) | `p95` | **11.25 ms** |

---

## HireHub walkthrough

The practice catalog contains 100 sample listings from 10 fictional companies in India. The 20 internships show monthly stipends. The 80 full-time roles show annual salaries. Real employer posts can appear alongside these examples.

### Home
![HireHub home](./ScreenShots/HireHubHome.png)

### Choose your account type
![HireHub role picker](./ScreenShots/HireHubRoles.png)

### Browse salaries and skills
![HireHub job board](./ScreenShots/HireHubJobs.png)

### Filter by work mode
![Hybrid job results](./ScreenShots/HireHubHybrid.png)

To practice, sign in as a job seeker, open a sample job and choose **Easy Apply**. Answer the screening question and upload a fictional PDF. Select **Submit Application**, then **Show Application Details** to check the status. Sample employers do not review submissions.

<details>
<summary>Archived JobPort screenshots (previous design)</summary>

## 🖼️ Screenshots (General Overview)

### 🌐 Common Pages

#### 1. Home Page
![HomePage](./ScreenShots/HomePage.png)  
The landing page for both job seekers and employers, with clear options to sign up or log in.

#### 2. Selection Options
![SelectionOptions](./ScreenShots/SelectionOptions.png)  
Role selection menu ensuring users choose the correct account type before signing up or logging in.

---

### 👤 Job Seeker Flow (15 Screenshots)

#### 1. Registering as a Job Seeker
![RegisteringJobSeeker](./ScreenShots/RegisteringJobSeeker.png)  
Signup form with required details (name, username, password, DOB, email) and optional profile picture & resume.

#### 2. Landing Job Page
![LandingJobPage](./ScreenShots/LandingJobPage.png)  
Main job listing interface with job cards on the left and job details on the right.

#### 3. Viewing More Jobs (Pagination)
![ViewingJobs](./ScreenShots/ViewingJobs.png)  
Pagination controls allow browsing through more job postings.

#### 4. Selected Job (Google Example)
![SelectedJobGoogle](./ScreenShots/SelectedJobGoogle.png)  
Detailed job view with responsibilities, skills, and application options.

#### 5. Search by Type
![SearchTypes](./ScreenShots/SearchTypes.png)  
Filter jobs by type (Full-time, Part-time, Internship, etc.).

#### 6. Searching for a Job
![SearchingForJob](./ScreenShots/SearchingForJob.png)  
Example of searching for internships — results show only relevant positions.

#### 7. Job Card Design
![JobCard](./ScreenShots/JobCard.png)  
Compact card layout displaying job title, company logo, location, and type.

#### 8. Saving a Job
![SavingGameDevJob](./ScreenShots/SavingGameDevJob.png)  
Saving a job triggers a toast notification and fills the save icon.

#### 9. My Jobs Page
![MyJobs](./ScreenShots/MyJobs.png)  
Tabs for Saved, Applied, and Interviews, with job counts in each category.

#### 10. Removing a Saved Job
![RemovingSavedJob](./ScreenShots/RemovingSavedJob.png)  
Removing a saved job instantly updates the list and count.

#### 11. Applying for a Saved Job
![ApplyingforGameDevJob](./ScreenShots/ApplyingforGameDevJob.png)  
Start of application process, beginning with screening questions.

#### 12. Application Details
![ApplicationDetails](./ScreenShots/ApplicationDeatils.png)  
Submitted application overview showing job info, resume link, and status.

#### 13. Notification Pop-Up
![NotificationPopUp](./ScreenShots/NotificationPopUp.png)  
Pop-up showing status changes for multiple job applications.

#### 14. Notification Closer Look
![NotificationCloserLook](./ScreenShots/NotificationCloserLook.png)  
Detailed pop-up view with company logos, job titles, and status updates.

#### 15. Notification from Bell
![NotificationFromBell](./ScreenShots/NotificationFromBell.png)  
Dropdown list of notifications accessible from the navbar bell icon.

---

### 🧑‍💼 Employer Flow (10 Screenshots)

#### 1. Employer Sign Up
![EmployerSignUp](./ScreenShots/EmployerSiginUp.png)  
Signup form for employers with account info, company name, industry, email, and logo.

#### 2. Employer Dashboard (Empty)
![DashboardGoogle](./ScreenShots/DashboardGoogle.png)  
Empty dashboard shown after signing in before any jobs are posted.

#### 3. Creating a Job (Step 1)
![CreatingJob](./ScreenShots/CreatingJob.png)  
Starting job creation by adding the title and description.

#### 4. Adding Required Skills
![CreatingJob4](./ScreenShots/CreatingJob4.png)  
Step for entering skills required for the position.

#### 5. Job Created Successfully
![CreatingJobSuccessfully](./ScreenShots/CreatingJobSucessfully.png)  
Confirmation screen with options to view the job or add another.

#### 6. Created Job Details
![CreatedJobDetails](./ScreenShots/CreatedJobDetails.png)  
Job details page with edit and delete controls.

#### 7. Dashboard After Adding Jobs
![DashboardGoogleAfterAddingJobs](./ScreenShots/DashboardGoogleAfteraddingJobs.png)  
Dashboard with counts for jobs and applicants after posting multiple jobs.

#### 8. Viewing Applicants
![ViewingApplicants](./ScreenShots/ViewingApplicants.png)  
List of applicants for a specific job.

#### 9. Viewing Application Details
![ViewingApplicationDetails](./ScreenShots/ViewingApplicationDetails.png)  
Detailed applicant view with resume link and application info.

#### 10. Status Changed to Accepted
![StatusChangedToAccepted](./ScreenShots/Statuschangedtoaccepted.png)  
Applicant status updated to "Accepted" with automatic notification.

---

</details>

## 📄 Full Walkthrough
To see **all 60+ screenshots** with detailed explanations for every step of both Job Seeker and Employer workflows:  
➡️ [**View Full Screenshot Walkthrough**](./Full_Walkthrough.md)

---

## 📂 Project Structure
```text
HireHub/
├── README.md
├── Full_Walkthrough.md
├── CLAUDE.md
├── docker-compose.yml
├── Backend/
│   └── JobPortal/
├── Frontend/
│   └── JobPortalFront/
└── ScreenShots/
```

## Credits

HireHub builds on [FullStackJobPortal](https://github.com/ahmedhossam32/FullStackJobPortal) by **ahmedhossam32** and its contributors. HireHub extends the original job portal with a candidate career coach, guided mock interviews, and live hiring alerts.
