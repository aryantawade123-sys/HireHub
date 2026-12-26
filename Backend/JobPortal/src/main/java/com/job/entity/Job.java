package com.job.entity;

import com.job.enums.JobType;
import com.job.enums.CompensationPeriod;
import com.job.enums.WorkMode;
import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Filter;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;

@Entity
@Table(name = "job", indexes = {
        @Index(name = "idx_job_active_posted_at", columnList = "active, posted_at"),
        @Index(name = "idx_job_active_location", columnList = "active, location"),
        @Index(name = "idx_job_active_type", columnList = "active, type"),
        @Index(name = "idx_job_active_work_mode", columnList = "active, work_mode"),
        @Index(name = "idx_job_employer_id", columnList = "employer_id"),
        @Index(name = "idx_job_tenant_id", columnList = "tenant_id")
})
@Filter(name = "tenantFilter", condition = "tenant_id = :tenantId")
@Filter(name = "tenantLoadByKeyFilter", condition = "tenant_id = :tenantId")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Job {
    @Column(columnDefinition="bigint default 0", updatable=false) private long views;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 5000)
    private String description;

    @Column(nullable = false)
    private String location;

    @Enumerated(EnumType.STRING)
    private JobType type;

    @Enumerated(EnumType.STRING)
    private WorkMode workMode;

    @Column(precision = 15, scale = 3)
    private BigDecimal compensationMinimum;

    @Column(precision = 15, scale = 3)
    private BigDecimal compensationMaximum;

    @Column(length = 3)
    private String compensationCurrency;

    @Enumerated(EnumType.STRING)
    private CompensationPeriod compensationPeriod;

    private LocalDateTime postedAt;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToOne(fetch = FetchType.LAZY)
    private Employer employer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tenant_id", nullable = false)
    private CompanyTenant tenant;

    @ElementCollection(fetch = FetchType.LAZY)
    @BatchSize(size = 25)
    private List<String> responsibilities;

    @ElementCollection(fetch = FetchType.LAZY)
    @BatchSize(size = 25)
    private List<String> requiredSkills;

    @ElementCollection(fetch = FetchType.LAZY)
    @BatchSize(size = 25)
    private List<String> screeningQuestions;


    @OneToMany(mappedBy = "job", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Application> applications;
}
