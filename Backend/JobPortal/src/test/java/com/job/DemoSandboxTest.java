package com.job;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.job.config.DemoSandbox;
import com.job.entity.*;
import com.job.enums.Role;
import com.job.service.impl.CloudinaryService;
import com.job.service.interfaces.FileStorageService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"CLOUDINARY_CLOUD_NAME=testing", "CLOUDINARY_API_KEY=testing",
        "CLOUDINARY_API_SECRET=testing", "auth.ratelimit.requests=100", "spring.datasource.url=jdbc:h2:mem:sandbox;MODE=PostgreSQL"})
@ActiveProfiles({"test","prod"})
@AutoConfigureMockMvc
@Transactional
class DemoSandboxTest {
    @Autowired DemoSandbox sandbox;
    @Autowired EntityManager db;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired FileStorageService storage;

    private User user(String name) {
        return db.createQuery("from User where username=:name", User.class).setParameter("name", name).getSingleResult();
    }

    @Test void prodLoginsAndSharedSessionRestrictions() throws Exception {
        assertInstanceOf(CloudinaryService.class, storage);
        for (String name : new String[]{"demo_seeker","seeker@hirehub.demo","demo_employer_1","employer1@hirehub.demo"}) {
            String role = name.contains("seeker") ? "JOB_SEEKER" : "EMPLOYER";
            var response = mvc.perform(post(name.contains("@") ? "/auth/login" : "/auth/signin")
                    .contentType("application/json").content("{\"username\":\""+name+"\",\"password\":\"Demo@12345\"}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.role").value(role)).andReturn().getResponse();
            String token = mapper.readTree(response.getContentAsString()).get("token").asText();
            mvc.perform(get("/user/me").header("Authorization","Bearer "+token)).andExpect(status().isOk());
            mvc.perform(post("/user/upload-profile-picture").header("Authorization","Bearer "+token))
                    .andExpect(status().isForbidden());
        }
    }

    @Test void collisionDoesNotConvertARealAccount() {
        var seeker = user("demo_seeker");
        seeker.setDemoAccount(false);
        assertThrows(IllegalStateException.class, sandbox::initialize);
        assertFalse(seeker.isDemoAccount());
    }

    @Test void resetPreservesRealUsersAndTheirHistory() throws Exception {
        assertEquals("0 0 0 * * *", DemoSandbox.class.getMethod("reset").getAnnotation(Scheduled.class).cron());
        JobSeeker demo = (JobSeeker) user("demo_seeker");
        Employer employer = (Employer) user("demo_employer_1");
        JobSeeker real = new JobSeeker();
        real.setName("Real"); real.setUsername("demo_seeker_extra"); real.setEmail("real@example.org");
        real.setDob(LocalDate.of(2000,1,1)); real.setPassword("unchanged"); real.setRole(Role.JOB_SEEKER);
        db.persist(real);
        Job job = new Job();
        job.setEmployer(employer); job.setTenant(employer.getTenant()); job.setTitle("test");
        job.setDescription("test"); job.setLocation("Mumbai"); db.persist(job);
        for (JobSeeker seeker : new JobSeeker[]{real,demo}) {
            seeker.getSavedJobs().add(job);
            Application app = new Application();
            app.setJob(job); app.setJobSeeker(seeker); db.persist(app);
            Notification alert = new Notification();
            alert.setRecipient(seeker); alert.setApplication(app); alert.setMessage("test"); db.persist(alert);
        }
        Notification employerAlert = new Notification();
        employerAlert.setRecipient(employer); employerAlert.setMessage("test"); db.persist(employerAlert);
        demo.setName("Changed"); demo.setResumeUrl("test"); employer.setCompanyName("Changed");
        db.flush(); db.clear();
        sandbox.initialize();
        sandbox.reset(); sandbox.reset(); db.flush(); db.clear();
        assertEquals("Demo Job Seeker",user("demo_seeker").getName());
        assertEquals("HireHub Sandbox",((Employer)user("demo_employer_1")).getCompanyName());
        assertNull(((JobSeeker)user("demo_seeker")).getResumeUrl());
        assertTrue(((JobSeeker)user("demo_seeker")).getSavedJobs().isEmpty());
        assertEquals(1,((JobSeeker)user("demo_seeker_extra")).getSavedJobs().size());
        assertEquals("unchanged",user("demo_seeker_extra").getPassword());
        assertEquals(real.getId(),db.createQuery("select a.jobSeeker.id from Application a",Long.class).getSingleResult());
        assertEquals(real.getId(),db.createQuery("select n.recipient.id from Notification n",Long.class).getSingleResult());
    }
}
