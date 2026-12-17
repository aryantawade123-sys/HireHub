package com.job.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class JobSkillMatchDTO {
    private int matchPercentage;
    private List<String> matchedSkills;
    private List<String> missingSkills;
    private boolean hasResume;
}
