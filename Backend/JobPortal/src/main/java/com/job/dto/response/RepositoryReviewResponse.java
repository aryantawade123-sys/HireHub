package com.job.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.Instant;
import java.util.List;

@Getter
@AllArgsConstructor
public class RepositoryReviewResponse {
    private final String repositoryName;
    private final String repositoryUrl;
    private final String description;
    private final String defaultBranch;
    private final List<String> languages;
    private final Instant latestCommitAt;
    private final List<ReviewSignal> signals;
    private final String disclaimer;

    @Getter
    @AllArgsConstructor
    public static class ReviewSignal {
        private final String name;
        private final boolean present;
        private final String detail;
    }
}
