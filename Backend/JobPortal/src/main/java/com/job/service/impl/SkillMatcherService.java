package com.job.service.impl;

import com.job.dto.response.JobSkillMatchDTO;
import com.job.entity.Job;
import com.job.entity.JobSeeker;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Pure Java keyword matcher comparing a job's {@code requiredSkills} against a candidate's
 * {@code extractedResumeText} with safe word-boundary handling and common tech aliases.
 */
@Service
public class SkillMatcherService {

    private static final Map<String, List<String>> SKILL_ALIASES = Map.ofEntries(
            Map.entry("js", List.of("javascript", "js")),
            Map.entry("javascript", List.of("javascript", "js")),
            Map.entry("ts", List.of("typescript", "ts")),
            Map.entry("typescript", List.of("typescript", "ts")),
            Map.entry("postgres", List.of("postgresql", "postgres")),
            Map.entry("postgresql", List.of("postgresql", "postgres")),
            Map.entry("spring", List.of("spring boot", "spring")),
            Map.entry("spring boot", List.of("spring boot", "spring")),
            Map.entry("node", List.of("node.js", "nodejs", "node")),
            Map.entry("nodejs", List.of("node.js", "nodejs", "node")),
            Map.entry("node.js", List.of("node.js", "nodejs", "node")),
            Map.entry("react", List.of("react", "react.js", "reactjs")),
            Map.entry("react.js", List.of("react", "react.js", "reactjs")),
            Map.entry("reactjs", List.of("react", "react.js", "reactjs")),
            Map.entry("k8s", List.of("kubernetes", "k8s")),
            Map.entry("kubernetes", List.of("kubernetes", "k8s")),
            Map.entry(".net", List.of(".net", "dotnet", "asp.net")),
            Map.entry("dotnet", List.of(".net", "dotnet", "asp.net")),
            Map.entry("c#", List.of("c#", "csharp")),
            Map.entry("csharp", List.of("c#", "csharp")),
            Map.entry("c++", List.of("c++", "cpp")),
            Map.entry("cpp", List.of("c++", "cpp"))
    );

    public JobSkillMatchDTO match(Job job, JobSeeker jobSeeker) {
        List<String> requiredSkills = job != null ? job.getRequiredSkills() : List.of();
        boolean hasResume = jobSeeker != null && (
                (jobSeeker.getResumeUrl() != null && !jobSeeker.getResumeUrl().isBlank())
                        || (jobSeeker.getExtractedResumeText() != null && !jobSeeker.getExtractedResumeText().isBlank())
        );
        String resumeText = jobSeeker != null ? jobSeeker.getExtractedResumeText() : null;
        return matchSkills(requiredSkills, resumeText, hasResume);
    }

    public JobSkillMatchDTO matchSkills(List<String> requiredSkills, String extractedResumeText, boolean hasResume) {
        List<String> cleanedRequired = cleanSkills(requiredSkills);

        if (!hasResume || extractedResumeText == null || extractedResumeText.isBlank()) {
            return new JobSkillMatchDTO(0, List.of(), cleanedRequired, hasResume);
        }

        if (cleanedRequired.isEmpty()) {
            return new JobSkillMatchDTO(0, List.of(), List.of(), true);
        }

        String normalizedResume = extractedResumeText.toLowerCase(Locale.ROOT);
        List<String> matched = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        for (String skill : cleanedRequired) {
            if (containsSkill(normalizedResume, skill)) {
                matched.add(skill);
            } else {
                missing.add(skill);
            }
        }

        int percentage = (int) Math.round((matched.size() * 100.0) / cleanedRequired.size());
        return new JobSkillMatchDTO(percentage, matched, missing, true);
    }

    private List<String> cleanSkills(List<String> skills) {
        if (skills == null || skills.isEmpty()) {
            return List.of();
        }
        Set<String> unique = new LinkedHashSet<>();
        for (String skill : skills) {
            if (skill != null && !skill.isBlank()) {
                if (unique.stream().noneMatch(skill.trim()::equalsIgnoreCase)) unique.add(skill.trim());
            }
        }
        return new ArrayList<>(unique);
    }

    private boolean containsSkill(String normalizedResume, String skill) {
        String lowerSkill = skill.toLowerCase(Locale.ROOT).trim();
        List<String> candidates = SKILL_ALIASES.getOrDefault(lowerSkill, List.of(lowerSkill));
        for (String candidate : candidates) {
            if (matchesBoundary(normalizedResume, candidate)) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesBoundary(String text, String term) {
        // Avoid matching "C" against "C++" or "C#"
        String rightBoundary = term.equals("c") ? "(?![\\p{Alnum}_+#])" : "(?![\\p{Alnum}_])";
        String regex = "(?<![\\p{Alnum}_])" + Pattern.quote(term) + rightBoundary;
        return Pattern.compile(regex).matcher(text).find();
    }
}
