package com.job.config;

import com.job.entity.*;
import com.job.enums.Role;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
@EnableScheduling
@ConditionalOnProperty(name = "app.demo-sandbox", havingValue = "true")
public class DemoSandbox {
    @PersistenceContext private EntityManager db;
    private final PasswordEncoder encoder;

    public DemoSandbox(PasswordEncoder encoder) { this.encoder = encoder; }

    @Transactional
    public void initialize() { ensureAccounts(false); }

    @Transactional
    @Scheduled(cron = "0 0 0 * * *")
    public void reset() {
        ensureAccounts(true);
        var ids = db.createQuery("select u.id from User u where u.demoAccount=true", Long.class).getResultList();
        for (String table : List.of("Notification n where n.recipient.id", "RefreshToken r where r.user.id")) {
            db.createQuery("delete from " + table + " in :ids").setParameter("ids", ids).executeUpdate();
        }
        var applications = db.createQuery("select a from Application a where a.jobSeeker.id in :ids", Application.class)
                .setParameter("ids", ids).getResultList();
        if (!applications.isEmpty()) {
            var keys = applications.stream().map(Application::getId).toList();
            db.createQuery("delete from ChatMessage m where m.chatRoom.id in (select r.id from ChatRoom r where r.applicationId in :keys)")
                    .setParameter("keys", keys).executeUpdate();
            db.createQuery("delete from ChatRoom r where r.applicationId in :keys").setParameter("keys", keys).executeUpdate();
            db.createQuery("update Notification n set n.application=null where n.application.id in :keys")
                    .setParameter("keys", keys).executeUpdate();
            applications.forEach(db::remove);
        }
    }

    private void ensureAccounts(boolean reset) {
        for (Role role : List.of(Role.JOB_SEEKER, Role.EMPLOYER)) {
            boolean seeker = role == Role.JOB_SEEKER;
            String login = seeker ? "demo_seeker" : "demo_employer_1";
            String email = seeker ? "seeker@hirehub.demo" : "employer1@hirehub.demo";
            var matches = db.createQuery("select u from User u where u.username=:login or u.email=:email", User.class)
                    .setParameter("login", login).setParameter("email", email).getResultList();
            User user;
            if (matches.isEmpty()) {
                user = seeker ? new JobSeeker() : new Employer();
                user.setDemoAccount(true);
                user.setRole(role);
            } else {
                user = matches.get(0);
                if (matches.size()!=1 || !user.isDemoAccount() || user.getRole()!=role) {
                    throw new IllegalStateException("Reserved demo identity already in use: " + login + ". No user overwritten.");
                }
                if (!reset) continue;
            }
            user.setName(seeker ? "Demo Job Seeker" : "Demo Recruiter");
            user.setUsername(login);
            user.setEmail(email);
            user.setPassword(encoder.encode("Demo@12345"));
            user.setProfilePictureUrl(null);
            user.setVerifiedDomain(null);
            user.setVerifiedEmployee(false);
            if (user instanceof JobSeeker candidate) {
                candidate.setDob(LocalDate.of(1998, 5, 15));
                candidate.getSavedJobs().clear();
                candidate.getSkills().clear();
                candidate.setResumeUrl(null);
                candidate.setResumeOriginalName(null);
                candidate.setExtractedResumeText(null);
            } else if (user instanceof Employer employer) {
                employer.setCompanyName("HireHub Sandbox");
                employer.setIndustry("Technology");
                if (employer.getTenant()==null) {
                    CompanyTenant tenant = new CompanyTenant(employer.getCompanyName());
                    db.persist(tenant);
                    employer.setTenant(tenant);
                }
            }
            if (matches.isEmpty()) db.persist(user);
        }
    }
}
