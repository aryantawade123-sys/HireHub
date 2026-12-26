package com.job.hub;

import com.job.entity.JobSeeker;
import com.job.service.impl.MockInterviewService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@lombok.RequiredArgsConstructor
public class CandidateCoach {

  private final MockInterviewService ai;

  record Question(
    @NotBlank @Size(max = 2500) String description,
    @NotBlank @Size(max = 800) String skills,
    @NotBlank @Size(max = 1200) String question,
    @Size(max = 5000) String history,
    boolean includeResume
  ) {}

  @PostMapping("/ai/coach")
  @PreAuthorize("hasRole('JOB_SEEKER')")
  @io.swagger.v3.oas.annotations.Operation(summary = "Ask for personalized job preparation advice")
  public Map<String, String> answer(
    @RequestAttribute("user") JobSeeker user,
    @Valid @RequestBody Question q
  ) {
    String resume = q.includeResume() ? Objects.toString(user.getExtractedResumeText(), "") : "";
    String reply = ai.coach(
      "Job: " +
        q.description() +
        "\nSkills: " +
        q.skills() +
        "\nResume: " +
        resume.substring(0, Math.min(6000, resume.length())) +
        "\nHistory: " +
        q.history() +
        "\nQuestion: " +
        q.question()
    );
    if (reply != null && !reply.isBlank()) return Map.of("mode", "AI coach", "answer", reply);
    var needed = SkillMatchService.detect(q.description());
    var known = SkillMatchService.detect(q.skills() + " " + resume);
    var overlap = new LinkedHashSet<>(needed);
    overlap.retainAll(known);
    needed.removeAll(known);
    String focus = needed.isEmpty()
      ? "a core responsibility from the job description"
      : needed.iterator().next();
    String question = q.question().toLowerCase(Locale.ROOT);
    String example = overlap.isEmpty() ? "your strongest relevant skill" : overlap.iterator().next();
    String advice;
    if (question.contains("resume") || question.contains("bullet")) {
      advice = "Choose one real example involving " + example + ". Try this bullet structure: Built [feature] using [tool] to solve [problem], resulting in [measured outcome]. Only include claims you can support.";
    } else if (question.contains("project") || question.contains("plan")) {
      advice = "Days 1–2: Pick one requirement involving " + focus + " and write a small acceptance test. Days 3–5: Build the smallest demo that passes. Day 6: Handle one failure case. Day 7: Record a walkthrough explaining your trade-offs.";
    } else {
      advice = "Practice " + focus + " first. Build a small example, then explain the choice, an alternative and the outcome. Use " + example + " as a starting point.";
    }
    return Map.of("mode","Offline skill guide · AI unavailable","answer",
      "Matching keywords: " + (overlap.isEmpty() ? "none detected" : String.join(", ", overlap))
      + ". Skills to check: " + (needed.isEmpty() ? "no additional keywords detected" : String.join(", ",needed)) + ".\n" + advice);
  }
}
