package com.job;

import com.job.entity.CompanyTenant;
import com.job.entity.Employer;
import com.job.entity.Job;
import com.job.entity.JobSeeker;
import com.job.enums.JobType;
import com.job.enums.Role;
import com.job.enums.WorkMode;
import com.job.repository.CompanyTenantRepository;
import com.job.repository.EmployerRepository;
import com.job.repository.JobRepository;
import com.job.repository.JobSeekerRepository;
import com.job.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ActiveProfiles("test")
@SpringBootTest
@AutoConfigureMockMvc
class JobMatchControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private CompanyTenantRepository tenantRepository;

    @Autowired
    private EmployerRepository employerRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private JobSeekerRepository jobSeekerRepository;

    @Test
    void authenticatedJobSeekerGetsFitScoreAndUnauthenticatedIsRejected() throws Exception {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        CompanyTenant tenant = tenantRepository.save(new CompanyTenant("MatchCo " + suffix));

        Employer employer = new Employer();
        employer.setName("Match Employer");
        employer.setUsername("emp_match_" + suffix);
        employer.setEmail("emp_match_" + suffix + "@example.com");
        employer.setPassword("encoded");
        employer.setRole(Role.EMPLOYER);
        employer.setCompanyName("MatchCo " + suffix);
        employer.setIndustry("Software");
        employer.setTenant(tenant);
        employer = employerRepository.save(employer);

        Job job = new Job();
        job.setTitle("Backend Engineer");
        job.setDescription("Build APIs");
        job.setLocation("Remote");
        job.setType(JobType.FULL_TIME);
        job.setWorkMode(WorkMode.REMOTE);
        job.setRequiredSkills(List.of("Java", "PostgreSQL", "Docker", "Kubernetes"));
        job.setPostedAt(LocalDateTime.now());
        job.setEmployer(employer);
        job.setTenant(tenant);
        job = jobRepository.save(job);

        JobSeeker seeker = new JobSeeker();
        seeker.setName("Match Seeker");
        seeker.setUsername("seeker_match_" + suffix);
        seeker.setEmail("seeker_match_" + suffix + "@example.com");
        seeker.setPassword("encoded");
        seeker.setRole(Role.JOB_SEEKER);
        seeker.setDob(LocalDate.of(1997, 3, 20));
        seeker.setResumeUrl("https://files.example.test/resume.pdf");
        seeker.setExtractedResumeText("Java backend developer experienced with Postgres and Docker.");
        seeker = jobSeekerRepository.save(seeker);

        String token = jwtUtil.generateToken(seeker.getUsername());

        mockMvc.perform(get("/jobs/" + job.getId() + "/match"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/jobs/" + job.getId() + "/match")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasResume").value(true))
                .andExpect(jsonPath("$.matchPercentage").value(75))
                .andExpect(jsonPath("$.matchedSkills.length()").value(3))
                .andExpect(jsonPath("$.missingSkills[0]").value("Kubernetes"));
    }
}
