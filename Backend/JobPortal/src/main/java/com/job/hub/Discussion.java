package com.job.hub;

import com.job.entity.User;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Discussion {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  String companyName;

  @ManyToOne
  User author;

  Long parentId;

  @Column(length = 2000)
  String content;

  LocalDateTime createdAt = LocalDateTime.now();
}
