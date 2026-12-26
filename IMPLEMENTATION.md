# HireHub update

Based on aryantawade123-sys/HireHub at febfb92. The source archive contains the full updated project. The patch applies to the same base with `git apply HireHub.patch`. Use just one delivery format.

## What's changed

- Career Coach at /coach uses the job description, editable skills and a career question. The optional resume checkbox includes up to 6,000 characters from the signed-in candidate's PDF. Anthropic receives the submitted context and recent chat history. The role and skill brief carry over to /mock-interview. Live interviews now include the job description. Offline practice offers five scripted questions with basic feedback. The offline coach uses keyword matching and templates.
- Company Insights and company profiles now display submitted reviews, three rating averages, interview difficulty, questions and replies. Anonymous posting requires login. Work codes are six digits, last up to five minutes, and permit five attempts. The badge checks an email domain against the normalized company name. This confirms mailbox access only. Use a curated company-domain mapping before treating it as proof of employment.
- PDFBox was already present. Detected skills populate profiles and personalized job cards without modifying cached listings. No OCR is included. Recruiter access records the first authorized resume link or local file request. It cannot confirm that a person read the document.
- Messages open at Reviewed, Interview and Offered. Participants exchange persisted messages via REST. JWT-authenticated STOMP at /ws-chat sends private refresh signals. Polling also refreshes the inbox every 20 seconds. Both roles have alerts with individual and bulk read controls.
- The employer dashboard adds job detail request counts, five active funnel stages, average skill match and bulk actions for up to 100 applications. Views are requests, not unique visitors. Withdrawn applications are excluded.
- Navigation uses click controls and separate signup and login states. The new screens use responsive cards, locally bundled Inter and visible empty states.

## Run locally

1. Use Java 17, Node 22.12 or newer, PostgreSQL and optionally Redis. Run `docker compose up -d` at the repository root for the database and Redis.
2. In Backend/JobPortal, copy src/main/resources/application.properties.example to src/main/resources/application.properties for a new installation. Keep the actual config private. Configure database credentials, a fresh random JWT_SECRET of at least 32 bytes, CACHE_TYPE (simple or redis), and the storage profile. The local Spring profile uses local disk. The default storage provider needs Cloudinary credentials.
3. For an existing PostgreSQL schema, back it up and apply src/main/resources/db/migration/V20261020_01__community_and_recruiting.sql before the upgrade. This project has no automatic Flyway runner. For an empty development database the example configuration uses Hibernate schema update.
4. Configure ANTHROPIC_API_KEY and optionally ANTHROPIC_MODEL on the server for live coaching and interviews. Configure MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD and APP_EMAIL_FROM for OTP mail. Keep keys out of the Vite environment. For a custom deployment set cors.allowed-origins and enable WebSocket upgrades. Redact Sec-WebSocket-Protocol headers in proxy logs because they carry the JWT.
5. Run `bash ./mvnw spring-boot:run -Dspring-boot.run.profiles=local` in Backend/JobPortal. In Frontend/JobPortalFront run `npm ci` then `npm run dev`. The default development URL is http://localhost:5173 and API is http://localhost:8080. VITE_API_URL overrides the API origin.
6. Upload a text-based resume in My Profile, open a job and choose Prepare with Career Coach. For no-key interview practice, select Offline practice before starting.

## Checks and limits

The Maven wrapper ran 84 tests with zero failures, errors or skips. The starting checkout provided 73 discovered tests. The new suite adds 11 cases. Frontend lint and production build passed. Vite warns about the main bundle size. Chromium checks covered signup menu persistence, coaching, mobile interview handoff, all five offline answers, company questions and reviews, and the inbox. Spring tests covered the JWT WebSocket upgrade and private delivery. The migration was applied twice against a minimal PostgreSQL-compatible PGlite fixture.

Local checks used H2 and simulated services for external dependencies. Live Anthropic, SMTP delivery, production storage, Redis and deployment were not verified. OTP state, rate limits and the STOMP broker are process-local. Use a single application instance or plan shared state and a broker for multi-instance operation. Review the pre-existing demo data seeder before production use.

Suggested commit message

`feat: add candidate coaching, company reviews, recruiting chat and hiring analytics`

## File inventory

### Added

- `Backend/JobPortal/src/main/java/com/job/hub/Alert.java`
- `Backend/JobPortal/src/main/java/com/job/hub/CandidateCoach.java`
- `Backend/JobPortal/src/main/java/com/job/hub/Chat.java`
- `Backend/JobPortal/src/main/java/com/job/hub/ChatMessage.java`
- `Backend/JobPortal/src/main/java/com/job/hub/ChatRoom.java`
- `Backend/JobPortal/src/main/java/com/job/hub/ChatSocket.java`
- `Backend/JobPortal/src/main/java/com/job/hub/Community.java`
- `Backend/JobPortal/src/main/java/com/job/hub/CompanyReview.java`
- `Backend/JobPortal/src/main/java/com/job/hub/Discussion.java`
- `Backend/JobPortal/src/main/java/com/job/hub/Hiring.java`
- `Backend/JobPortal/src/main/java/com/job/hub/Inbox.java`
- `Backend/JobPortal/src/main/java/com/job/hub/JobPersonalization.java`
- `Backend/JobPortal/src/main/java/com/job/hub/SkillMatchService.java`
- `Backend/JobPortal/src/main/java/com/job/hub/WorkEmail.java`
- `Backend/JobPortal/src/main/resources/db/migration/V20261020_01__community_and_recruiting.sql`
- `Backend/JobPortal/src/test/java/com/job/hub/HubTest.java`
- `Frontend/JobPortalFront/src/hub/Analytics.jsx`
- `Frontend/JobPortalFront/src/hub/Coach.jsx`
- `Frontend/JobPortalFront/src/hub/Community.jsx`
- `Frontend/JobPortalFront/src/hub/Hub.css`
- `Frontend/JobPortalFront/src/hub/Messages.jsx`
- `Frontend/JobPortalFront/src/hub/Rating.jsx`
- `Frontend/JobPortalFront/src/hub/openResume.js`
- `Frontend/JobPortalFront/src/hub/useDismiss.js`
- `IMPLEMENTATION.md`

### Modified

- `Backend/JobPortal/pom.xml`
- `Backend/JobPortal/src/main/java/com/job/config/CorsConfig.java`
- `Backend/JobPortal/src/main/java/com/job/config/SecurityConfig.java`
- `Backend/JobPortal/src/main/java/com/job/designpatterns/Observer/JobSeekerNotificationObserver.java`
- `Backend/JobPortal/src/main/java/com/job/dto/response/ApplicationResponseDTO.java`
- `Backend/JobPortal/src/main/java/com/job/dto/response/EmployerProfileDTO.java`
- `Backend/JobPortal/src/main/java/com/job/dto/response/JobResponseDTO.java`
- `Backend/JobPortal/src/main/java/com/job/dto/response/JobSeekerProfileDTO.java`
- `Backend/JobPortal/src/main/java/com/job/entity/Application.java`
- `Backend/JobPortal/src/main/java/com/job/entity/Job.java`
- `Backend/JobPortal/src/main/java/com/job/entity/JobSeeker.java`
- `Backend/JobPortal/src/main/java/com/job/entity/Notification.java`
- `Backend/JobPortal/src/main/java/com/job/entity/User.java`
- `Backend/JobPortal/src/main/java/com/job/filter/AuthRateLimitFilter.java`
- `Backend/JobPortal/src/main/java/com/job/repository/NotificationRepository.java`
- `Backend/JobPortal/src/main/java/com/job/security/JwtAuthFilter.java`
- `Backend/JobPortal/src/main/java/com/job/service/impl/ApplicationServiceImpl.java`
- `Backend/JobPortal/src/main/java/com/job/service/impl/LocalFileStorageService.java`
- `Backend/JobPortal/src/main/java/com/job/service/impl/MockInterviewService.java`
- `Backend/JobPortal/src/main/java/com/job/service/impl/ProfileServiceImpl.java`
- `Backend/JobPortal/src/main/java/com/job/service/impl/S3FileStorageService.java`
- `Backend/JobPortal/src/main/java/com/job/service/impl/SkillMatcherService.java`
- `Backend/JobPortal/src/test/java/com/job/filter/AuthRateLimitFilterTest.java`
- `Backend/JobPortal/src/test/java/com/job/service/impl/ResumeParserServiceTest.java`
- `Frontend/JobPortalFront/package-lock.json`
- `Frontend/JobPortalFront/package.json`
- `Frontend/JobPortalFront/src/App.jsx`
- `Frontend/JobPortalFront/src/components/AppliedJobCard.jsx`
- `Frontend/JobPortalFront/src/components/JobCard.jsx`
- `Frontend/JobPortalFront/src/components/JobDetails.jsx`
- `Frontend/JobPortalFront/src/components/MyJobCard.jsx`
- `Frontend/JobPortalFront/src/components/navbar/NavbarEmployer.jsx`
- `Frontend/JobPortalFront/src/components/navbar/NavbarGuest.jsx`
- `Frontend/JobPortalFront/src/components/navbar/NavbarJobSeeker.jsx`
- `Frontend/JobPortalFront/src/index.css`
- `Frontend/JobPortalFront/src/modals/EmployerModal.jsx`
- `Frontend/JobPortalFront/src/modals/JobSeekerModal.jsx`
- `Frontend/JobPortalFront/src/pages/ApplicationDetailsEmployerPage.jsx`
- `Frontend/JobPortalFront/src/pages/CompanyProfile.jsx`
- `Frontend/JobPortalFront/src/pages/EmployerDashboard.jsx`
- `Frontend/JobPortalFront/src/pages/Home.jsx`
- `Frontend/JobPortalFront/src/pages/JobApplicantsPage.jsx`
- `Frontend/JobPortalFront/src/pages/JobSeekerProfilePage.jsx`
- `Frontend/JobPortalFront/src/pages/Jobs.jsx`
- `Frontend/JobPortalFront/src/pages/MockInterviewPage.jsx`
- `Frontend/JobPortalFront/src/pages/MyJobsPage.jsx`

