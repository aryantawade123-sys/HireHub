package com.job.hub;

import com.job.designpatterns.Observer.ApplicationObserver;
import com.job.entity.*;
import com.job.enums.ApplicationStatus;
import com.job.exception.ResourceNotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat/rooms")
@lombok.RequiredArgsConstructor
public class Chat implements ApplicationObserver {

  private final EntityManager em;
  private final ApplicationEventPublisher events;
  static final Set<ApplicationStatus> active = EnumSet.of(
    ApplicationStatus.REVIEWED,
    ApplicationStatus.INTERVIEW,
    ApplicationStatus.OFFERED
  );

  public void notify(JobSeeker s, Application a) {
    if (
      !active.contains(a.getStatus()) ||
      !em
        .createQuery("from ChatRoom where applicationId=:a", ChatRoom.class)
        .setParameter("a", a.getId())
        .getResultList()
        .isEmpty()
    ) return;
    var r = new ChatRoom();
    r.applicationId = a.getId();
    r.seekerId = s.getId();
    r.employerId = a.getJob().getEmployer().getId();
    em.persist(r);
  }

  boolean allowed(ChatRoom r, User u) {
    if (r == null || (!u.getId().equals(r.employerId) && !u.getId().equals(r.seekerId))) return false;
    var a = em.find(Application.class, r.applicationId);
    return a != null && active.contains(a.getStatus());
  }

  ChatRoom room(Long id, User u) {
    var r = em.find(ChatRoom.class, id);
    if (!allowed(r, u)) throw new ResourceNotFoundException("Chat unavailable");
    return r;
  }

  record Room(Long id, Long applicationId, String label) {}

  record Text(@NotBlank @Size(max = 2000) String content) {}

  record Message(
    Long id,
    String content,
    Long senderId,
    boolean mine,
    boolean isRead,
    LocalDateTime sentAt
  ) {}

  @Operation(summary = "List unlocked conversations")
  @GetMapping
  @Transactional
  public List<Room> rooms(@RequestAttribute("user") User u) {
    for (var a : em
      .createQuery(
        "from Application a where a.status in :active and (a.jobSeeker.id=:id or a.job.employer.id=:id) and not exists(select r.id from ChatRoom r where r.applicationId=a.id)",
        Application.class
      )
      .setParameter("active", active)
      .setParameter("id", u.getId())
      .getResultList())
      notify(a.getJobSeeker(), a);
    return em
      .createQuery("from ChatRoom where employerId=:id or seekerId=:id order by id desc", ChatRoom.class)
      .setParameter("id", u.getId())
      .getResultList()
      .stream()
      .filter(r -> allowed(r, u))
      .map(r -> {
        var a = em.find(Application.class, r.applicationId);
        return new Room(
          r.id,
          r.applicationId,
          a.getJob().getTitle() +
            " · " +
            (u instanceof Employer ? a.getJobSeeker().getName() : a.getJob().getEmployer().getCompanyName())
        );
      })
      .toList();
  }

  @Operation(summary = "Read messages as a participant")
  @GetMapping("/{id}/messages")
  @Transactional
  public List<Message> messages(@PathVariable Long id, @RequestAttribute("user") User u) {
    return em
      .createQuery("from ChatMessage where chatRoom=:r order by id", ChatMessage.class)
      .setParameter("r", room(id, u))
      .getResultList()
      .stream()
      .map(m -> {
        boolean mine = u.getId().equals(m.senderId);
        if (!mine) m.isRead = true;
        return new Message(m.id, m.content, m.senderId, mine, m.isRead, m.sentAt);
      })
      .toList();
  }

  @Operation(summary = "Send a private message")
  @PostMapping("/{id}/messages")
  @Transactional
  public Message send(
    @PathVariable Long id,
    @RequestAttribute("user") User u,
    @Valid @RequestBody Text text
  ) {
    var r = room(id, u);
    var m = new ChatMessage();
    m.chatRoom = r;
    m.senderId = u.getId();
    m.content = text.content.trim();
    em.persist(m);
    events.publishEvent(
      new Alert(
        u.getId().equals(r.seekerId) ? r.employerId : r.seekerId,
        "New recruiter chat message",
        r.applicationId
      )
    );
    return new Message(m.id, m.content, m.senderId, true, false, m.sentAt);
  }
}
