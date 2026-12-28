package com.job.hub;

import com.job.dto.response.NotificationDTO;
import com.job.entity.*;
import com.job.exception.ResourceNotFoundException;
import com.job.repository.NotificationRepository;
import com.job.service.impl.NotificationServiceImpl;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.transaction.annotation.*;
import org.springframework.transaction.event.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@lombok.RequiredArgsConstructor
public class Inbox {

  private final NotificationRepository repo;
  private final NotificationServiceImpl mapper;
  private final EntityManager em;
  private final SimpMessagingTemplate socket;
  private final NotificationStreams streams;

  @Async("taskExecutor")
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public void deliver(Alert a) {
    var n = new Notification();
    n.setRecipient(em.getReference(User.class, a.recipient()));
    n.setMessage(a.message());
    if (a.application() != null) n.setApplication(em.getReference(Application.class, a.application()));
    repo.saveAndFlush(n);
    var dto = mapper.mapToDTO(n);
    org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
      new org.springframework.transaction.support.TransactionSynchronization() {
        public void afterCommit() {
          streams.publish(a.recipient(), dto);
          socket.convertAndSendToUser(a.recipient().toString(), "/queue/events", "refresh");
        }
      }
    );
  }

  @Operation(summary = "List my notifications")
  @GetMapping
  @Transactional(readOnly = true)
  public List<NotificationDTO> list(@RequestAttribute("user") User u) {
    return repo.findByRecipientOrderByCreatedAtDesc(u).stream().map(mapper::mapToDTO).toList();
  }

  @Operation(summary = "Count unread alerts")
  @GetMapping("/unread-count")
  public int count(@RequestAttribute("user") User u) {
    return repo.countByRecipientAndSeenFalse(u);
  }

  @Operation(summary = "Mark my notification read")
  @PatchMapping("/{id}/read")
  @Transactional
  public void read(@RequestAttribute("user") User u, @PathVariable Long id) {
    repo
      .findById(id)
      .filter(n -> n.getRecipient().getId().equals(u.getId()))
      .orElseThrow(() -> new ResourceNotFoundException("Notification not found"))
      .setSeen(true);
  }

  @Operation(summary = "Mark all my notifications read")
  @PatchMapping("/read-all")
  @Transactional
  public void all(@RequestAttribute("user") User u) {
    em.createQuery("update Notification n set n.seen=true where n.recipient=:u")
      .setParameter("u", u)
      .executeUpdate();
  }
}
