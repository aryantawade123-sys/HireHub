package com.job.service.impl;

import com.job.dto.response.JobSkillMatchDTO;
import com.job.entity.Job;
import com.job.entity.JobSeeker;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SkillMatcherServiceTest {

    private final SkillMatcherService matcher = new SkillMatcherService();

    @Test
    void normalMatchCalculatesPercentageAndLists() {
        JobSkillMatchDTO result = matcher.matchSkills(
                List.of("Java", "Spring Boot", "Docker", "Kubernetes"),
                "Experienced in Java, Spring Boot, and Docker containers.",
                true
        );

        assertTrue(result.isHasResume());
        assertEquals(75, result.getMatchPercentage());
        assertEquals(List.of("Java", "Spring Boot", "Docker"), result.getMatchedSkills());
        assertEquals(List.of("Kubernetes"), result.getMissingSkills());
    }

    @Test
    void handlesSpecialCharactersAndAliasesWithSafeBoundaries() {
        JobSkillMatchDTO result = matcher.matchSkills(
                List.of("C++", ".NET", "PostgreSQL", "JavaScript", "C"),
                "Built microservices with C++, ASP.NET Core, Postgres, and JS.",
                true
        );

        assertEquals(80, result.getMatchPercentage());
        assertEquals(List.of("C++", ".NET", "PostgreSQL", "JavaScript"), result.getMatchedSkills());
        assertEquals(List.of("C"), result.getMissingSkills());
    }

    @Test
    void handlesMissingResumeAndZeroRequiredSkills() {
        Job jobWithSkills = new Job();
        jobWithSkills.setRequiredSkills(List.of("Java", "SQL"));
        JobSeeker noResumeSeeker = new JobSeeker();

        JobSkillMatchDTO missingResumeResult = matcher.match(jobWithSkills, noResumeSeeker);
        assertFalse(missingResumeResult.isHasResume());
        assertEquals(0, missingResumeResult.getMatchPercentage());
        assertTrue(missingResumeResult.getMatchedSkills().isEmpty());
        assertEquals(List.of("Java", "SQL"), missingResumeResult.getMissingSkills());

        JobSkillMatchDTO zeroSkillsResult = matcher.matchSkills(List.of(), "Java Developer", true);
        assertTrue(zeroSkillsResult.isHasResume());
        assertEquals(0, zeroSkillsResult.getMatchPercentage());
        assertTrue(zeroSkillsResult.getMatchedSkills().isEmpty());
        assertTrue(zeroSkillsResult.getMissingSkills().isEmpty());
    }
}
