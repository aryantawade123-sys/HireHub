package com.job.hub;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class ChatRoom {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @Column(unique = true)
  Long applicationId;

  Long employerId, seekerId;
  LocalDateTime createdAt = LocalDateTime.now();
}
