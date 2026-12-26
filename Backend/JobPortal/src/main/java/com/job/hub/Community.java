package com.job.hub;

import com.job.entity.User;
import com.job.exception.BadRequestException;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.cache.annotation.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@lombok.RequiredArgsConstructor
public class Community {

  private final EntityManager em;
  private final WorkEmail verification;
  private final ApplicationEventPublisher events;

  record Address(@NotBlank @Email @Size(max = 254) String email) {}

  record Confirm(
    @NotBlank @Email @Size(max = 254) String email,
    @NotNull @Pattern(regexp = "[0-9]{6}") String code
  ) {}

  @Operation(summary = "Send work email code")
  @PostMapping("/company/verify-email")
  public void request(@RequestAttribute("user") User u, @Valid @RequestBody Address a) {
    verification.request(u, a.email);
  }

  @Operation(summary = "Confirm work email")
  @PostMapping("/company/verify-email/confirm")
  public void confirm(@RequestAttribute("user") User u, @Valid @RequestBody Confirm a) {
    verification.confirm(u, a.email, a.code);
  }

  record Review(
    @NotBlank @Size(max = 120) String companyName,
    @Min(1) @Max(5) int overallRating,
    @Min(1) @Max(5) int cultureRating,
    @Min(1) @Max(5) int salaryGrowthRating,
    @NotNull CompanyReview.Difficulty interviewDifficulty,
    @NotBlank @Size(max = 2000) String pros,
    @NotBlank @Size(max = 2000) String cons
  ) {}

  @Operation(summary = "Publish a company review")
  @PostMapping("/reviews")
  @Transactional
  @CacheEvict(value = "companyReviews", allEntries = true)
  public void post(@RequestAttribute("user") User u, @RequestBody @Valid Review input) {
    var r = new CompanyReview();
    r.companyName = input.companyName.trim();
    r.reviewer = u;
    r.overallRating = input.overallRating;
    r.cultureRating = input.cultureRating;
    r.salaryGrowthRating = input.salaryGrowthRating;
    r.pros = input.pros;
    r.cons = input.cons;
    r.interviewDifficulty = input.interviewDifficulty;
    r.isVerifiedEmployee = WorkEmail.verified(u, r.companyName);
    em.persist(r);
  }

  @Operation(summary = "Read anonymous reviews and company averages")
  @GetMapping("/reviews")
  @Transactional(readOnly = true)
  @Cacheable(value = "companyReviews", key = "#companyName.trim().toLowerCase()")
  public HashMap<String, Object> reviews(@RequestParam @NotBlank @Size(max = 120) String companyName) {
    var rows = em
      .createQuery(
        "from CompanyReview where lower(companyName)=lower(:name) order by id desc",
        CompanyReview.class
      )
      .setParameter("name", companyName.trim())
      .getResultList();
    var result = new HashMap<String, Object>();
    result.put(
      "overall",
      rows
        .stream()
        .mapToInt(r -> r.overallRating)
        .average()
        .orElse(0)
    );
    result.put(
      "culture",
      rows
        .stream()
        .mapToInt(r -> r.cultureRating)
        .average()
        .orElse(0)
    );
    result.put(
      "salaryGrowth",
      rows
        .stream()
        .mapToInt(r -> r.salaryGrowthRating)
        .average()
        .orElse(0)
    );
    var reviews = new ArrayList<Map<String, Object>>();
    for (var r : rows)
      reviews.add(
        new HashMap<>(
          Map.of(
            "id",
            r.id,
            "overallRating",
            r.overallRating,
            "cultureRating",
            r.cultureRating,
            "salaryGrowthRating",
            r.salaryGrowthRating,
            "pros",
            r.pros,
            "cons",
            r.cons,
            "interviewDifficulty",
            r.interviewDifficulty.name(),
            "isVerifiedEmployee",
            r.isVerifiedEmployee,
            "createdAt",
            r.createdAt.toString()
          )
        )
      );
    result.put("reviews", reviews);
    return result;
  }

  record Post(
    @NotBlank @Size(max = 120) String companyName,
    @NotBlank @Size(max = 2000) String content,
    Long parentId
  ) {}

  record ThreadItem(
    Long id,
    Long parentId,
    String content,
    boolean isVerifiedEmployee,
    LocalDateTime createdAt
  ) {}

  @Operation(summary = "Ask or reply to a company question")
  @PostMapping("/discussions")
  @Transactional
  public void discuss(@RequestAttribute("user") User u, @Valid @RequestBody Post post) {
    var d = new Discussion();
    d.companyName = post.companyName.trim();
    d.author = u;
    d.parentId = post.parentId;
    d.content = post.content;
    if (d.parentId != null) {
      var root = em.find(Discussion.class, d.parentId);
      if (
        root == null || root.parentId != null || !root.companyName.equalsIgnoreCase(d.companyName)
      ) throw new BadRequestException("Invalid question");
      if (!root.author.getId().equals(u.getId())) events.publishEvent(
        new Alert(root.author.getId(), "New reply to your question about " + d.companyName, null)
      );
    }
    em.persist(d);
  }

  @Operation(summary = "Read company questions and replies")
  @GetMapping("/discussions")
  @Transactional(readOnly = true)
  public List<ThreadItem> list(@RequestParam String companyName) {
    return em
      .createQuery("from Discussion where lower(companyName)=lower(:name) order by id desc", Discussion.class)
      .setParameter("name", companyName.trim())
      .getResultList()
      .stream()
      .map(d ->
        new ThreadItem(d.id, d.parentId, d.content, WorkEmail.verified(d.author, d.companyName), d.createdAt)
      )
      .toList();
  }
}
