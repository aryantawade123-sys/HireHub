package com.job.service.impl;

import com.job.exception.BadRequestException;
import com.job.exception.RepositoryProviderException;
import com.job.exception.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withResourceNotFound;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

class PublicRepositoryReviewServiceTest {

    private MockRestServiceServer server;
    private PublicRepositoryReviewService service;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://api.github.com")
                .defaultHeader("Accept", "application/vnd.github+json")
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .defaultHeader("User-Agent", "HireHub-Public-Repository-Review");
        server = MockRestServiceServer.bindTo(builder).build();
        service = new PublicRepositoryReviewService(builder.build());
    }

    @Test
    void parsesOnlyPublicGithubRepositoryMetadataAndSignals() {
        expectJson("/repos/acme/hirehub", """
                {"full_name":"acme/hirehub","description":"A hiring platform","default_branch":"main"}
                """);
        expectJson("/repos/acme/hirehub/languages", """
                {"Java":1200,"JavaScript":800}
                """);
        expectJson("/repos/acme/hirehub/commits?per_page=1", """
                [{"commit":{"committer":{"date":"2026-10-01T12:00:00Z"}}}]
                """);
        expectJson("/repos/acme/hirehub/readme", """
                {"name":"README.md"}
                """);

        var response = service.review("https://github.com/acme/hirehub.git/");

        assertEquals("acme/hirehub", response.getRepositoryName());
        assertEquals("https://github.com/acme/hirehub", response.getRepositoryUrl());
        assertEquals("A hiring platform", response.getDescription());
        assertEquals("main", response.getDefaultBranch());
        assertEquals(2, response.getLanguages().size());
        assertEquals("2026-10-01T12:00:00Z", response.getLatestCommitAt().toString());
        assertTrue(response.getSignals().stream().allMatch(signal -> signal.isPresent()));
        assertTrue(response.getDisclaimer().contains("does not inspect source quality"));
        server.verify();
    }

    @Test
    void rejectsNonCanonicalOrNonGithubUrlsBeforeMakingRequests() {
        assertThrows(BadRequestException.class,
                () -> service.review("https://github.com.evil.example/acme/repo"));
        assertThrows(BadRequestException.class,
                () -> service.review("https://user@github.com/acme/repo"));
        assertThrows(BadRequestException.class,
                () -> service.review("http://github.com/acme/repo"));
        assertThrows(BadRequestException.class,
                () -> service.review("https://github.com/acme/repo?redirect=example"));
        server.verify();
    }

    @Test
    void reportsMissingRepositoriesAndProviderAvailabilityErrors() {
        server.expect(requestTo("https://api.github.com/repos/acme/missing"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withResourceNotFound());
        assertThrows(ResourceNotFoundException.class,
                () -> service.review("https://github.com/acme/missing"));

        server.reset();
        server.expect(requestTo("https://api.github.com/repos/acme/private"))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withStatus(HttpStatus.FORBIDDEN));
        assertThrows(RepositoryProviderException.class,
                () -> service.review("https://github.com/acme/private"));
        server.verify();
    }

    private void expectJson(String path, String json) {
        server.expect(requestTo("https://api.github.com" + path))
                .andExpect(method(HttpMethod.GET))
                .andRespond(withSuccess(json, MediaType.APPLICATION_JSON));
    }
}
