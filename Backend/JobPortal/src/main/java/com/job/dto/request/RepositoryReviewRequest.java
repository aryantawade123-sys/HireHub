package com.job.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RepositoryReviewRequest(
        @NotBlank(message = "A public GitHub repository URL is required")
        @Size(max = 300, message = "Repository URL must not exceed 300 characters")
        String repositoryUrl
) {
}
