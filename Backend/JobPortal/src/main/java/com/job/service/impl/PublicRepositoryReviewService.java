package com.job.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.job.dto.response.RepositoryReviewResponse;
import com.job.exception.BadRequestException;
import com.job.exception.RepositoryProviderException;
import com.job.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class PublicRepositoryReviewService {

    private static final Pattern REPOSITORY_SEGMENT = Pattern.compile("[A-Za-z0-9_.-]{1,100}");
    private static final String DISCLAIMER =
            "This report summarizes public repository metadata only. It does not inspect source quality, verify authorship, or rank candidates.";

    private final RestClient githubClient;

    @Autowired
    public PublicRepositoryReviewService(RestClient.Builder restClientBuilder) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(8));
        this.githubClient = createGithubClient(restClientBuilder, requestFactory);
    }

    PublicRepositoryReviewService(RestClient githubClient) {
        this.githubClient = githubClient;
    }

    private RestClient createGithubClient(RestClient.Builder restClientBuilder,
                                          JdkClientHttpRequestFactory requestFactory) {
        return restClientBuilder
                .baseUrl("https://api.github.com")
                .requestFactory(requestFactory)
                .defaultHeader("Accept", "application/vnd.github+json")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .defaultHeader("User-Agent", "HireHub-Public-Repository-Review")
                .build();
    }

    public RepositoryReviewResponse review(String repositoryUrl) {
        RepositoryCoordinates coordinates = parseRepositoryUrl(repositoryUrl);
        try {
            String repositoryPath = "/repos/{owner}/{repo}";
            JsonNode repository = githubClient.get()
                    .uri(repositoryPath, coordinates.owner(), coordinates.repository())
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode languageData = githubClient.get()
                    .uri(repositoryPath + "/languages", coordinates.owner(), coordinates.repository())
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode commits = githubClient.get()
                    .uri(repositoryPath + "/commits?per_page=1", coordinates.owner(), coordinates.repository())
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode readme = githubClient.get()
                    .uri(repositoryPath + "/readme", coordinates.owner(), coordinates.repository())
                    .retrieve()
                    .body(JsonNode.class);

            return toResponse(repository, languageData, commits, readme, coordinates.canonicalUrl());
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 404) {
                throw new ResourceNotFoundException("Public GitHub repository not found");
            }
            throw new RepositoryProviderException("GitHub could not provide repository metadata", exception);
        } catch (RestClientException exception) {
            throw new RepositoryProviderException("GitHub repository metadata is temporarily unavailable", exception);
        }
    }

    private RepositoryReviewResponse toResponse(JsonNode repository, JsonNode languageData, JsonNode commits,
                                                  JsonNode readme, String canonicalUrl) {
        if (repository == null || repository.isNull()) {
            throw new RepositoryProviderException("GitHub returned an empty repository response",
                    new IllegalStateException("Repository metadata response is empty"));
        }
        if (!hasText(repository.path("full_name"))) {
            throw new RepositoryProviderException("GitHub returned incomplete repository metadata",
                    new IllegalStateException("Repository full name is missing"));
        }

        List<String> languages = new ArrayList<>();
        if (languageData != null && languageData.isObject()) {
            Iterator<String> languageNames = languageData.fieldNames();
            while (languageNames.hasNext()) {
                languages.add(languageNames.next());
            }
        }

        Instant latestCommitAt = null;
        if (commits != null && commits.isArray() && !commits.isEmpty()) {
            JsonNode commitDate = commits.path(0).path("commit").path("committer").path("date");
            if (commitDate.isTextual()) {
                try {
                    latestCommitAt = Instant.parse(commitDate.asText());
                } catch (java.time.format.DateTimeParseException ignored) {
                    latestCommitAt = null;
                }
            }
        }

        List<RepositoryReviewResponse.ReviewSignal> signals = List.of(
                signal("Description", hasText(repository.path("description")), "A repository description is present."),
                signal("README", readme != null && !readme.isNull(), "A README is available for reviewer context."),
                signal("Language metadata", !languages.isEmpty(), languages.isEmpty()
                        ? "GitHub reports no primary languages for this repository."
                        : "GitHub reports " + languages.size() + " language(s)."),
                signal("Commit activity", latestCommitAt != null, latestCommitAt == null
                        ? "A recent commit date could not be determined."
                        : "Latest commit: " + latestCommitAt));

        return new RepositoryReviewResponse(
                repository.path("full_name").asText(),
                canonicalUrl,
                nullableText(repository.path("description")),
                nullableText(repository.path("default_branch")),
                List.copyOf(languages),
                latestCommitAt,
                signals,
                DISCLAIMER);
    }

    private RepositoryReviewResponse.ReviewSignal signal(String name, boolean present, String detail) {
        return new RepositoryReviewResponse.ReviewSignal(name, present, detail);
    }

    private boolean hasText(JsonNode value) {
        return value != null && value.isTextual() && !value.asText().isBlank();
    }

    private String nullableText(JsonNode value) {
        return hasText(value) ? value.asText() : null;
    }

    private RepositoryCoordinates parseRepositoryUrl(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("A public GitHub repository URL is required");
        }
        try {
            URI uri = URI.create(value.trim());
            String path = uri.getRawPath();
            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || !"github.com".equalsIgnoreCase(uri.getHost())
                    || uri.getPort() != -1
                    || uri.getUserInfo() != null
                    || uri.getQuery() != null
                    || uri.getFragment() != null
                    || path == null) {
                throw new BadRequestException("Provide a canonical https://github.com/{owner}/{repository} URL");
            }

            String[] segments = path.replaceFirst("^/", "").split("/");
            if (segments.length > 0 && segments[segments.length - 1].isEmpty()) {
                segments = java.util.Arrays.copyOf(segments, segments.length - 1);
            }
            if (segments.length != 2
                    || !REPOSITORY_SEGMENT.matcher(segments[0]).matches()
                    || !REPOSITORY_SEGMENT.matcher(segments[1]).matches()) {
                throw new BadRequestException("Provide a canonical https://github.com/{owner}/{repository} URL");
            }
            String repository = segments[1].toLowerCase(Locale.ROOT).endsWith(".git")
                    ? segments[1].substring(0, segments[1].length() - 4) : segments[1];
            if (repository.isBlank() || ".".equals(repository) || "..".equals(repository)
                    || ".".equals(segments[0]) || "..".equals(segments[0])) {
                throw new BadRequestException("Provide a valid GitHub owner and repository");
            }
            return new RepositoryCoordinates(segments[0], repository,
                    "https://github.com/" + segments[0] + "/" + repository);
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException("Provide a valid GitHub repository URL");
        }
    }

    private record RepositoryCoordinates(String owner, String repository, String canonicalUrl) {
    }
}
