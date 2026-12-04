# HireHub — Full-Stack Job Portal

HireHub is a customized and extended version of an open-source full-stack job portal.

The project provides separate workflows for job seekers and employers, including authentication, job management, applications, applicant management, application status updates, resume uploads, and notifications.

## Project Background

This project started from the open-source repository:

https://github.com/ahmedhossam32/FullStackJobPortal

The original project and its authors retain their respective rights and attribution.

I used the project as a learning base and extended/customized parts of the application while testing the complete job-seeker and employer workflows locally.

## What I Worked On

The following are changes and improvements made during my work on the project:

- Added working `/jobs/:id` routing for direct job-detail navigation.
- Improved the Job Seeker "My Jobs" page to dynamically count applications with `INTERVIEW` status.
- Added/updated application status presentation in the Job Seeker workflow.
- Configured Cloudinary-based resume uploads through environment variables.
- Tested the complete application workflow:
  - Job seeker registration/login
  - Employer registration/login
  - Job creation
  - Job editing and deletion
  - Job application
  - Screening question and answer collection for employer review
  - Resume upload
  - Employer applicant management
  - Application status updates
  - Job seeker status tracking
- Added project-level documentation and screenshots for the tested workflows.

## Features

### Job Seeker

- Register and log in
- Browse jobs
- Search/filter jobs
- View job details
- Save jobs
- Apply for jobs
- Upload resumes
- Get resume-based job matches with Anthropic AI, including match reasons, matched skills, and growth areas
- Generate skill-specific study outlines and portfolio project ideas for identified job-skill gaps
- Practice role-based mock interviews with optional browser speech input and feedback on answer clarity
- View submitted applications
- Track application status
- Withdraw applications
- View interview-status applications
- Receive application-status notifications

### Employer

- Register and log in
- Create jobs
- Edit jobs
- Delete jobs
- View posted jobs
- View applicants
- View application details
- Update application status
- Manage the hiring workflow
- View dashboard statistics
- Generate editable AI-assisted job description drafts from role titles and skill tags
- Ask the recruiter assistant to search employer-scoped applicants, compare up to 10 resumes against skill keywords, summarize a candidate resume, or draft an interview email

## Tech Stack

### Backend

- Java
- Spring Boot
- Spring Security
- JWT Authentication
- Spring Data JPA
- Hibernate
- PostgreSQL
- Maven
- Cloudinary

### Frontend

- React
- Vite
- JavaScript
- React Router
- Axios
- Tailwind CSS
- Lucide React

## Employer Tenant Isolation

Employers are assigned a company tenant at registration. Jobs and applications carry that tenant key. The MVC tenant interceptor enables query filters for authenticated employer requests and a load-by-key filter for jobs/applications, using the tenant ID loaded from the authenticated employer record. It disables both filters during request cleanup, including when controller execution fails. Job-seeker and unauthenticated public job discovery remain cross-tenant by design.

For an existing PostgreSQL deployment, take a verified backup and run `src/main/resources/db/migration/V20261017_01__company_tenant_isolation.sql` before deploying the tenant-aware application. The script creates a distinct tenant for each existing employer, then backfills jobs and applications from their employer/job ownership. New employer signups receive a new tenant. Recruiter membership is admin-provisioned; moving an employer between tenants must also update that employer's jobs and applications in the same controlled migration/transaction. Do not group accounts by company name alone.

The existing `GlobalExceptionHandler` returns sanitized, structured errors; an employer request with no tenant membership receives a `TENANT_CONTEXT_REQUIRED` response rather than executing without a tenant filter. Verify the SQL migration against a production-like database copy before rollout.

## Compensation Benchmarking

Employers can optionally publish a compensation minimum and maximum, ISO 4217 currency, and period (`ANNUAL`, `MONTHLY`, or `HOURLY`) when creating or editing a job. Compensation values use the currency's minor-unit precision (up to three decimal places). The public `GET /jobs/compensation/benchmark?title=engineer&location=remote&currency=USD&period=ANNUAL` endpoint aggregates only active postings with matching title text, currency, and period; location is optional. It returns minimum/maximum posted bounds and the average of each posting's range midpoint. Results are suppressed unless at least three postings match, and no employer or individual posting data is returned. This is a listing-derived estimate, not verified market-survey data. Older postings remain valid with no compensation range.

For existing PostgreSQL deployments, back up the database and apply `src/main/resources/db/migration/V20261019_01__compensation_benchmarking.sql` before deploying this version. Hibernate's development schema update does not replace the production migration process.

## ESOP Vesting Calculator

Authenticated job seekers can calculate vested and unvested share units using `POST /offers/vesting/calculate`. The calculator supports monthly or quarterly schedules, cliffs, and vesting terms up to 600 months. It uses the grant date and requested as-of date, reports whole vested units, and rounds down fractional units. It does not estimate share value, tax, liquidity, or legal entitlement, and it does not store the submitted terms.

## Git-Integrated Repository Review

Employers can submit a public `https://github.com/{owner}/{repository}` URL to `POST /ai/repository-review`. HireHub retrieves repository metadata, declared languages, README presence, and the latest commit date from GitHub's unauthenticated public API. URL parsing only accepts the exact `github.com` host and a two-segment repository path; user-supplied URLs are never fetched directly. No source files are downloaded or executed, no scores or candidate rankings are produced, and results are not persisted. Requests use the existing `/ai` rate limit. GitHub's unauthenticated API rate limits apply.

### Silver-medalist re-engagement

Employers can mark rejected applicants as silver medalists for future roles. The pool is employer-scoped, and candidates are automatically removed from it if their application status changes from `REJECTED`. The dashboard provides a prefilled `mailto:` draft only; HireHub does not send re-engagement messages automatically. For existing PostgreSQL deployments, back up the database and apply `src/main/resources/db/migration/V20261018_01__silver_medalist_reengagement.sql` before deploying the updated application.
- React Toastify

## Architecture

```text
React + Vite Frontend
        |
        | REST API
        v
Spring Boot Backend
        |
        +---- Spring Security + JWT
        |
        +---- Service Layer
        |
        +---- Repository Layer
        |
        v
PostgreSQL Database

Resume / File Uploads
        |
        v
Cloudinary

Project Structure
HireHub/
│
├── Backend/
│   └── JobPortal/
│       ├── src/
│       ├── pom.xml
│       └── Dockerfile
│
├── Frontend/
│   └── JobPortalFront/
│       ├── src/
│       ├── package.json
│       └── vite.config.js
│
├── ScreenShots/
├── Full_Walkthrough.md
├── README.md
└── .gitignore

Local Setup
Requirements
Install:
- Java 17+
- Maven
- Node.js
- npm
- PostgreSQL
Backend
cd Backend\JobPortal
mvn spring-boot:run

For AI features, set `ANTHROPIC_API_KEY` in the backend environment before starting the API. Resume matching analyzes PDF resumes up to 5MB against up to 50 active jobs; uploads are sent to Anthropic for analysis and are not saved to a HireHub profile. Job seekers can request a study outline and portfolio project idea for up to 10 skill gaps from `POST /ai/skill-gap-plan`; generated recommendations are suggestions, not verified courses, providers, or credentials. Employers can generate editable job-description drafts from role titles and tags; drafts are not saved or published until reviewed and submitted. Job seekers can use the authenticated `POST /ai/mock-interview` endpoint for a five-question role practice session; conversation data is sent to Anthropic and is not persisted by HireHub. Browser speech recognition is optional and depends on browser support.

Employers can send a JSON request containing a `prompt` (up to 1,500 characters) to the authenticated `POST /ai/recruiter-agent` endpoint. The assistant's applicant tools are restricted to the signed-in employer's applications. Skill searches analyze at most 10 recent matching application resumes per tool call, with a 5MB per-file and 12MB per-request cap; resume URLs must be hosted on HireHub's Cloudinary storage. Resume contents are sent to Anthropic for analysis. The assistant can draft interview emails but does not send messages or make hiring decisions. AI requests are rate-limited by the existing `ai.ratelimit` settings. Do not commit the API key.

Backend runs on:
http://localhost:8080

Frontend
Open another terminal:
cd Frontend\JobPortalFront
npm install
npm run dev

Frontend runs on:
http://localhost:5173

Database
The backend uses PostgreSQL.
Create a database named:
Database
hirehub

Database credentials should be provided through environment variables.
Do not commit real credentials or secrets.
Environment Variables
Sensitive configuration is intentionally excluded from Git.
Example configuration is provided in:

Backend/JobPortal/.env.example

Cloudinary credentials should also be supplied through environment variables.
Authentication
HireHub uses JWT-based authentication.
The application supports role-based access for:

JOB_SEEKER
EMPLOYER

Protected backend endpoints validate the authenticated user and role before allowing access.
Application Workflow
Job Seeker
    |
    v
Browse Jobs
    |
    v
View Job
    |
    v
Apply + Upload Resume
    |
    v
Employer Reviews Application
    |
    v
Employer Updates Status
    |
    v
Job Seeker Sees Updated Status

Testing Performed
The following workflows were tested locally:
- Job seeker authentication
- Employer authentication
- Job creation
- Job editing
- Job deletion
- Job application
- Resume upload through Cloudinary
- My Applications
- Employer applicant management
- Application status updates
- Interview-status tracking
- Job detail navigation
- Frontend production build
Testing Notes
The frontend production build completes successfully.
The backend unit tests pass for the observer-related tests. The full Maven test suite also contains an integration test that requires a working Docker environment through Testcontainers.
Security Notes
- Real application secrets are excluded from Git.
- Database credentials are not committed.
- Cloudinary credentials are not committed.
- JWT configuration is supplied through environment variables.
- .gitignore excludes local sensitive configuration and generated build files.
Screenshots
The ScreenShots/ directory contains screenshots of the tested Job Seeker and Employer workflows.
See:

Full_Walkthrough.md
for the detailed walkthrough.
Future Improvements
Possible future improvements include:
- Production deployment
- Email notification configuration
- Advanced job-search filters
- Automated CI testing
- Additional application-status workflows
- Improved production monitoring
Author
Aryan Tawade
GitHub:
https://github.com/aryantawade123-sys
Attribution
This repository is a customized and extended version of:
https://github.com/ahmedhossam32/FullStackJobPortal
The original project is credited above. This repository does not claim the original implementation as entirely my own.

for the detailed walkthrough.
Future Improvements
Possible future improvements include:
- Production deployment
- Email notification configuration
- Advanced job-search filters
- Automated CI testing
- Additional application-status workflows
- Improved production monitoring
Author
Aryan Tawade
GitHub:
https://github.com/aryantawade123-sys
Attribution
This repository is a customized and extended version of:
https://github.com/ahmedhossam32/FullStackJobPortal
The original project is credited above. This repository does not claim the original implementation as entirely my own.
