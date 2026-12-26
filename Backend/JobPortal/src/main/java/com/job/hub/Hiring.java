package com.job.hub;

import com.job.entity.*;
import com.job.enums.ApplicationStatus;
import com.job.exception.*;
import com.job.repository.JobRepository;
import com.job.service.interfaces.*;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employer")
@lombok.RequiredArgsConstructor
public class Hiring {

  private final JobRepository jobs;
  private final EntityManager em;
  private final SkillMatchService skills;
  private final IApplicationService applications;
  private final ApplicationEventPublisher events;
  private final FileStorageService files;

  Application owned(Long id, Employer owner) {
    var a = em.find(Application.class, id, LockModeType.PESSIMISTIC_WRITE);
    if (
      a == null || !owner.getId().equals(a.getJob().getEmployer().getId())
    ) throw new ResourceNotFoundException("Application not found");
    return a;
  }

  @Operation(summary = "Open an applicant resume and record first access")
  @GetMapping("/applications/{id}/resume")
  @Transactional
  public org.springframework.http.ResponseEntity<?> resume(
    @PathVariable Long id,
    @RequestAttribute("user") Employer owner
  ) {
    var a = owned(id, owner);
    if (a.getResumeUrl() == null) throw new ResourceNotFoundException("Resume missing");
    String url = files.getDownloadUrl(a.getResumeUrl());
    boolean local = files instanceof com.job.service.impl.LocalFileStorageService;
    if (!local && (url == null || !url.startsWith("https://"))) throw new BadRequestException(
      "Resume storage needs HTTPS download links"
    );
    if (!a.isResumeViewed()) {
      a.setResumeViewed(true);
      a.setResumeViewedAt(LocalDateTime.now());
      events.publishEvent(new Alert(a.getJobSeeker().getId(), "Resume viewed by recruiter", id));
    }
    var response = org.springframework.http.ResponseEntity.ok().cacheControl(
      org.springframework.http.CacheControl.noStore()
    );
    if (local) {
      var file = new org.springframework.core.io.FileSystemResource(
        java.nio.file.Path.of(java.net.URI.create(url))
      );
      var type = file.getFilename().toLowerCase(Locale.ROOT).endsWith(".pdf")
        ? org.springframework.http.MediaType.APPLICATION_PDF
        : org.springframework.http.MediaType.APPLICATION_OCTET_STREAM;
      return response.contentType(type).body(file);
    }
    return response.body(Map.of("url", url));
  }

  record Applicant(Long id, String name, ApplicationStatus status, int match) {}

  record Stats(
    Long id,
    String title,
    long views,
    int totalApplicants,
    Map<ApplicationStatus, Integer> funnel,
    double averageMatch,
    List<Applicant> applicants
  ) {}

  @Operation(summary = "Per-job recruiting funnel, views and skill matches")
  @GetMapping("/analytics")
  @Transactional(readOnly = true)
  public List<Stats> analytics(@RequestAttribute("user") Employer owner) {
    return jobs
      .findByEmployer(owner)
      .stream()
      .map(j -> {
        var funnel = new EnumMap<ApplicationStatus, Integer>(ApplicationStatus.class);
        for (var stage : ApplicationStatus.values())
          if (stage != ApplicationStatus.WITHDRAWN) funnel.put(stage, 0);
        var candidates = j
          .getApplications()
          .stream()
          .filter(a -> funnel.containsKey(a.getStatus()))
          .map(a -> {
            funnel.merge(a.getStatus(), 1, Integer::sum);
            return new Applicant(
              a.getId(),
              a.getJobSeeker().getName(),
              a.getStatus(),
              skills.match(a.getJobSeeker(), j).getMatchPercentage()
            );
          })
          .toList();
        return new Stats(
          j.getId(),
          j.getTitle(),
          j.getViews(),
          candidates.size(),
          funnel,
          candidates.stream().mapToInt(Applicant::match).average().orElse(0),
          candidates
        );
      })
      .toList();
  }

  record Bulk(
    @NotEmpty @Size(max = 100) Set<@NotNull Long> applicationIds,
    @NotNull ApplicationStatus status
  ) {}

  @Operation(summary = "Update up to 100 owned applications together")
  @PatchMapping("/applications/bulk-status")
  @Transactional
  public void bulk(@RequestAttribute("user") Employer owner, @Valid @RequestBody Bulk b) {
    if (b.status == ApplicationStatus.WITHDRAWN) throw new BadRequestException(
      "Only candidates can withdraw"
    );
    var targets = b.applicationIds
      .stream()
      .sorted()
      .map(id -> owned(id, owner))
      .toList();
    for (var a : targets)
      if (a.getStatus() != b.status) applications.updateApplicationStatus(a.getId(), b.status, owner);
  }
}
