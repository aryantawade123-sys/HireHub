package com.job.hub;

import com.job.entity.User;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(indexes = @Index(columnList = "company_name"))
public class CompanyReview {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @Column(name = "company_name")
  String companyName;

  @ManyToOne
  User reviewer;

  int overallRating, cultureRating, salaryGrowthRating;

  @Enumerated(EnumType.STRING)
  Difficulty interviewDifficulty;

  @Column(length = 2000)
  String pros;

  @Column(length = 2000)
  String cons;

  boolean isVerifiedEmployee;

  public enum Difficulty {
    EASY,
    MEDIUM,
    HARD,
  }

  LocalDateTime createdAt = LocalDateTime.now();
}
