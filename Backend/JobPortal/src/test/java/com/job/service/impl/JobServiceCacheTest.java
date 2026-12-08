package com.job.service.impl;

import com.job.dto.request.JobRequestDTO;
import com.job.entity.CompanyTenant;
import com.job.entity.Employer;
import com.job.entity.Job;
import com.job.enums.JobType;
import com.job.enums.WorkMode;
import com.job.repository.JobRepository;
import com.job.service.interfaces.IJobService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cache.CacheManager;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ActiveProfiles("test")
@SpringBootTest
class JobServiceCacheTest {

    @Autowired
    private IJobService jobService;

    @Autowired
    private CacheManager cacheManager;

    @MockitoBean
    private JobRepository jobRepository;

    private Employer employer;
    private Job sampleJob;

    @BeforeEach
    void setUp() {
        cacheManager.getCacheNames().forEach(name -> {
            var cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        });

        CompanyTenant tenant = new CompanyTenant("Acme Corp");
        tenant.setId(1L);

        employer = new Employer();
        employer.setId(10L);
        employer.setUsername("acme_hr");
        employer.setCompanyName("Acme Corp");
        employer.setTenant(tenant);

        sampleJob = new Job();
        sampleJob.setId(100L);
        sampleJob.setTitle("Backend Engineer");
        sampleJob.setDescription("Build Spring Boot services");
        sampleJob.setLocation("Remote");
        sampleJob.setType(JobType.FULL_TIME);
        sampleJob.setWorkMode(WorkMode.REMOTE);
        sampleJob.setPostedAt(LocalDateTime.now());
        sampleJob.setActive(true);
        sampleJob.setEmployer(employer);
        sampleJob.setTenant(tenant);
    }

    @Test
    void getJobByIdUsesCacheAndCreateJobEvictsCaches() {
        when(jobRepository.findByIdWithEmployer(100L)).thenReturn(Optional.of(sampleJob));
        when(jobRepository.save(any(Job.class))).thenReturn(sampleJob);

        var first = jobService.getJobById(100L);
        var second = jobService.getJobById(100L);

        assertEquals("Backend Engineer", first.getTitle());
        assertEquals("Backend Engineer", second.getTitle());
        verify(jobRepository, times(1)).findByIdWithEmployer(100L);

        JobRequestDTO dto = new JobRequestDTO();
        dto.setTitle("Staff Engineer");
        dto.setDescription("Lead architecture");
        dto.setLocation("Remote");
        dto.setType(JobType.FULL_TIME);
        dto.setWorkMode(WorkMode.REMOTE);
        jobService.createJob(dto, employer);

        jobService.getJobById(100L);
        verify(jobRepository, times(2)).findByIdWithEmployer(100L);
    }

    @Test
    void getAllJobsSortedByDateCachesByPageAndSize() {
        when(jobRepository.findAllWithEmployer(any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(sampleJob)));

        jobService.getAllJobsSortedByDate(0, 10);
        jobService.getAllJobsSortedByDate(0, 10);
        jobService.getAllJobsSortedByDate(1, 10);

        verify(jobRepository, times(2)).findAllWithEmployer(any(Pageable.class));
    }
}
