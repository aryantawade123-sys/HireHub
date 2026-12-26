package com.job.hub;

import com.job.dto.response.*;
import com.job.entity.*;
import com.job.service.impl.SkillMatcherService;
import java.util.*;
import org.springframework.stereotype.Service;

@Service
public class SkillMatchService {

  private static final SkillMatcherService matcher = new SkillMatcherService();
  static final List<String> dictionary = List.of(
    "Java",
    "Spring Boot",
    "React",
    "SQL",
    "PostgreSQL",
    "Docker",
    "AWS",
    "Python",
    "Node.js",
    "Git",
    "JavaScript",
    "TypeScript",
    "Redis",
    "Kubernetes",
    "Angular",
    "Vue",
    "MySQL",
    "MongoDB",
    "Azure",
    "C++",
    "C#",
    "Linux",
    "HTML",
    "CSS",
    "Kafka",
    "Terraform",
    "Go",
    "REST",
    "GraphQL",
    "Excel",
    "Figma"
  );

  public static Set<String> detect(String text) {
    return new LinkedHashSet<>(matcher.matchSkills(dictionary, text, true).getMatchedSkills());
  }

  public static Set<String> skills(JobSeeker s) {
    return s.getSkills() == null || s.getSkills().isEmpty()
      ? detect(s.getExtractedResumeText())
      : s.getSkills();
  }

  public JobSkillMatchDTO match(JobSeeker s, Job j) {
    return match(s, j.getRequiredSkills());
  }

  public JobSkillMatchDTO match(JobSeeker s, List<String> required) {
    String text = Objects.toString(s.getExtractedResumeText(), "") + " " + String.join(", ", skills(s));
    return matcher.matchSkills(required, text, !text.isBlank());
  }
}
