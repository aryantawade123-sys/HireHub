package com.job.hub;

import com.job.controller.JobController;
import com.job.dto.response.*;
import com.job.entity.JobSeeker;
import jakarta.persistence.EntityManager;
import org.springframework.beans.BeanUtils;
import org.springframework.core.MethodParameter;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;

@ControllerAdvice(assignableTypes = JobController.class)
@lombok.RequiredArgsConstructor
public class JobPersonalization implements ResponseBodyAdvice<Object> {

  private final EntityManager em;
  private final SkillMatchService skills;

  public boolean supports(MethodParameter p, Class<? extends HttpMessageConverter<?>> c) {
    return true;
  }

  @Transactional
  public Object beforeBodyWrite(
    Object body,
    MethodParameter p,
    MediaType t,
    Class<? extends HttpMessageConverter<?>> c,
    ServerHttpRequest req,
    ServerHttpResponse res
  ) {
    if (req.getMethod() != HttpMethod.GET) return body;
    if (body instanceof JobResponseDTO j) em.createQuery(
      "update Job j set j.views=coalesce(j.views,0)+1 where j.id=:id"
    )
      .setParameter("id", j.getId())
      .executeUpdate();
    var auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null || !(auth.getPrincipal() instanceof JobSeeker s)) return body;
    res.getHeaders().setCacheControl("private, no-store");
    if (body instanceof JobResponseDTO j) return personalize(j, s);
    if (body instanceof PageResponseDTO<?> page) return new PageResponseDTO<>(
      page
        .getContent()
        .stream()
        .map(i -> i instanceof JobResponseDTO j ? personalize(j, s) : i)
        .toList(),
      page.getCurrentPage(),
      page.getTotalPages(),
      page.getTotalElements(),
      page.getPageSize(),
      page.isLast()
    );
    return body;
  }

  JobResponseDTO personalize(JobResponseDTO j, JobSeeker s) {
    var copy = new JobResponseDTO();
    BeanUtils.copyProperties(j, copy);
    var score = skills.match(s, j.getRequiredSkills());
    copy.setMatchPercentage(score.getMatchPercentage());
    copy.setMatchedSkills(score.getMatchedSkills());
    copy.setMissingSkills(score.getMissingSkills());
    return copy;
  }
}
