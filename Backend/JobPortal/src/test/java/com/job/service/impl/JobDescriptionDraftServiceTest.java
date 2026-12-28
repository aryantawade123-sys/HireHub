package com.job.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.job.dto.request.JobDescriptionDraftRequest;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class JobDescriptionDraftServiceTest {

    private final JobDescriptionDraftService service =
            new JobDescriptionDraftService(new ObjectMapper(), "", "test-model");

    @Test
    void missingProviderReturnsEditableTemplate() {
        JobDescriptionDraftRequest request = new JobDescriptionDraftRequest(
                "Frontend Engineer",
                List.of("React", "TypeScript"),
                "Mid-level",
                "Remote",
                "REMOTE",
                "FULL_TIME");

        var draft = service.generateDraft(request);
        assertTrue(draft.template());
        assertEquals(request.title(), draft.title());
        assertEquals(request.tags(), draft.requiredSkills());
        assertTrue(draft.description().contains("React"));
        assertEquals(4, draft.responsibilities().size());
    }

    @Test
    void normalizesBackendTagsAndAvoidsDuplicates() {
        var draft = service.generateDraft(new JobDescriptionDraftRequest("Backend Developer",
                List.of("java ", "sql ", "sprinboot", "microservices", "Spring Boot"), null, null, null, null));
        assertEquals(List.of("Java", "SQL", "Spring Boot", "Microservices"), draft.requiredSkills());
        assertTrue(draft.responsibilities().stream().anyMatch(task -> task.contains("Spring Boot")));
    }
}
