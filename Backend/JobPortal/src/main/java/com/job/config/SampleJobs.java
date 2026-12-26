package com.job.config;

import com.job.entity.CompanyTenant;
import com.job.entity.Employer;
import com.job.entity.Job;
import com.job.enums.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Component
@ConditionalOnProperty(name = "app.sample-jobs", havingValue = "true")
public class SampleJobs implements CommandLineRunner {
    @PersistenceContext private EntityManager db;

    private record Team(String name, String city, String product) {}
    private static final Team[] TEAMS = {
        new Team("AmberGrid", "Bengaluru", "solar production forecasts"),
        new Team("ParcelFinch", "Mumbai", "last-mile delivery tracking"),
        new Team("BlueKite Learning", "Pune", "interactive coding lessons"),
        new Team("LedgerFern", "Hyderabad", "small business invoicing"),
        new Team("MetroSprout", "Delhi", "public transit planning"),
        new Team("CloudPeepal", "Chennai", "cloud cost monitoring"),
        new Team("CraftPocket", "Noida", "a marketplace for local artists"),
        new Team("FieldMint", "Ahmedabad", "crop yield analytics"),
        new Team("CoralRoute", "Kochi", "travel itinerary planning"),
        new Team("PixelHarbour", "Gurugram", "collaborative design tools")
    };

    private record Track(String role, String skills, String task) {}
    private static final Track[] TRACKS = {
        new Track("Frontend Developer", "React,TypeScript,CSS", "Build accessible dashboards with keyboard navigation"),
        new Track("Java Backend Developer", "Java,Spring Boot,PostgreSQL", "Implement paginated REST APIs and tune database queries"),
        new Track("Data Analyst", "SQL,Excel,Power BI", "Define product metrics and investigate unusual trends"),
        new Track("Android Developer", "Kotlin,Jetpack Compose,Room", "Build offline screens that sync after reconnecting"),
        new Track("DevOps Engineer", "Docker,Kubernetes,AWS", "Automate releases and monitor service health"),
        new Track("Product Designer", "Figma,Prototyping,UX Research", "Test onboarding prototypes with first-time users"),
        new Track("QA Engineer", "Playwright,JavaScript,Postman", "Automate browser tests for core user journeys"),
        new Track("Machine Learning Engineer", "Python,PyTorch,NumPy", "Evaluate predictive models against historical data"),
        new Track("Full Stack Developer", "React,Node.js,MongoDB", "Deliver account settings across web and API layers"),
        new Track("Data Engineer", "Spark,Python,Airflow", "Build daily ingestion pipelines with data quality checks"),
        new Track("iOS Developer", "Swift,SwiftUI,XCTest", "Improve screen transitions and add UI tests"),
        new Track("Python Developer", "Django,Python,Redis", "Implement background tasks and reliable retries"),
        new Track("Cloud Engineer", "Azure,Terraform,Linux", "Provision repeatable staging environments"),
        new Track("Business Analyst", "SQL,Tableau,Jira", "Translate customer feedback into acceptance criteria"),
        new Track("Platform Engineer", "Go,gRPC,Docker", "Improve service latency through tracing and benchmarks"),
        new Track("Technical Writer", "Markdown,Git,OpenAPI", "Write tested examples for developer guides"),
        new Track("Database Engineer", "PostgreSQL,SQL,Linux", "Optimize reporting queries and test backups"),
        new Track("Product Manager", "Analytics,Roadmapping,Jira", "Prioritize customer requests and measure adoption"),
        new Track("Flutter Developer", "Dart,Flutter,Firebase", "Develop cross-platform forms with input validation"),
        new Track("Site Reliability Engineer", "Linux,Prometheus,Grafana", "Define reliability targets and build service dashboards")
    };

    @Override
    @Transactional
    public void run(String... args) {
        // The batch and its marker are committed together. Never reset existing listings.
        if (db.createQuery("select count(e) from Employer e where e.email = :marker", Long.class)
                .setParameter("marker", "catalog0@hirehub.invalid").getSingleResult() > 0) return;

        Employer[] owners = new Employer[TEAMS.length];
        for (int i = 0; i < TEAMS.length; i++) {
            String company = TEAMS[i].name + " (Sample)";
            CompanyTenant tenant = new CompanyTenant(company);
            db.persist(tenant);
            Employer owner = new Employer();
            owner.setTenant(tenant);
            owner.setCompanyName(company);
            owner.setIndustry("Technology");
            owner.setName(company);
            owner.setRole(Role.EMPLOYER);
            owner.setUsername("sample_" + UUID.randomUUID().toString().substring(0, 12));
            owner.setEmail("catalog" + i + "@hirehub.invalid");
            owner.setPassword(new BCryptPasswordEncoder().encode(UUID.randomUUID().toString()));
            db.persist(owner);
            owners[i] = owner;
        }

        String[] levels = {"Fresher", "Intern", "Associate", "Senior", "Lead"};
        String[] experience = {"0–1 years", "Students and recent graduates", "1–3 years", "3–5 years", "6+ years"};
        int[] floors = {400000, 15000, 800000, 1600000, 2400000};
        LocalDateTime now = LocalDateTime.now();
        for (int i = 0; i < 100; i++) {
            int level = (i + i / TRACKS.length) % levels.length;
            int team = (i + 3 * (i / TRACKS.length)) % TEAMS.length;
            Track track = TRACKS[i % TRACKS.length];
            boolean intern = level == 1;
            int minimum = floors[level] + (i % 7) * (intern ? 2000 : 50000);
            Job job = new Job();
            job.setEmployer(owners[team]);
            job.setTenant(owners[team].getTenant());
            job.setTitle(track.role + " — " + levels[level]);
            job.setLocation(TEAMS[team].city + ", India");
            job.setWorkMode(WorkMode.values()[(i + 1) % 3]);
            job.setType(intern ? JobType.INTERNSHIP : JobType.FULL_TIME);
            job.setPostedAt(now.minusMinutes(37L * i));
            job.setDescription("Practice listing only. Use a sample resume. No real hiring. "
                    + experience[level] + ". Join the team working on " + TEAMS[team].product + ". " + track.task + ".");
            job.setResponsibilities(List.of(track.task, level < 2 ? "Review your work with a mentor each week" :
                    "Review team deliverables and document important decisions"));
            job.setRequiredSkills(List.of(track.skills.split(",")));
            job.setScreeningQuestions(List.of("How would you approach this task? " + track.task + "."));
            job.setCompensationCurrency("INR");
            job.setCompensationPeriod(intern ? CompensationPeriod.MONTHLY : CompensationPeriod.ANNUAL);
            job.setCompensationMinimum(BigDecimal.valueOf(minimum));
            job.setCompensationMaximum(BigDecimal.valueOf(minimum + (intern ? 8000 : 300000)));
            db.persist(job);
        }
    }
}
