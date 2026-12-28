package com.job.designpatterns.Observer;

import com.job.entity.Application;
import com.job.entity.JobSeeker;
import com.job.enums.ApplicationStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class JobSeekerNotificationObserver implements ApplicationObserver {

    private static final int MAX_TITLE_LENGTH = 100;
    private static final int MAX_COMPANY_LENGTH = 80;

    private final org.springframework.context.ApplicationEventPublisher events;

    @Override
    public void applied(Application application) {
        var job = application.getJob();
        events.publishEvent(new com.job.hub.Alert(job.getEmployer().getId(),
                "New application for " + truncate(job.getTitle(), MAX_TITLE_LENGTH), application.getId()));
    }

    @Override
    public void notify(JobSeeker jobSeeker, Application application) {
        String message = buildMessage(
                application.getJob().getTitle(),
                application.getJob().getEmployer().getCompanyName(),
                application.getStatus()
        );

        events.publishEvent(new com.job.hub.Alert(jobSeeker.getId(), message, application.getId()));
        log.info("Notification created for user: {} regarding application for job: '{}'",
                jobSeeker.getUsername(), application.getJob().getTitle());
    }

    static String buildMessage(String jobTitle, String companyName, ApplicationStatus status) {
        String statusLabel = status.name().substring(0, 1).toUpperCase() + status.name().substring(1).toLowerCase();
        return String.format(
                "Update: Your application for '%s' at %s has been %s.",
                truncate(jobTitle, MAX_TITLE_LENGTH),
                truncate(companyName, MAX_COMPANY_LENGTH),
                statusLabel
        );
    }

    private static String truncate(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        if (value.length() <= maxLength) {
            return value;
        }
        return value.substring(0, maxLength - 1) + "…";
    }
}
