package com.job.hub;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class ChatMessage {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  Long id;

  @ManyToOne
  ChatRoom chatRoom;

  Long senderId;

  @Column(length = 2000)
  String content;

  boolean isRead;
  LocalDateTime sentAt = LocalDateTime.now();
}
