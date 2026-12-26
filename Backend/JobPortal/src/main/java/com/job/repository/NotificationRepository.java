package com.job.repository;

import com.job.entity.User;
import com.job.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    @Query("SELECT n FROM Notification n LEFT JOIN FETCH n.application a LEFT JOIN FETCH a.job j LEFT JOIN FETCH j.employer WHERE n.recipient = :recipient ORDER BY n.createdAt DESC")
    List<Notification> findByRecipientOrderByCreatedAtDesc(@Param("recipient") User recipient);

    void deleteAllByRecipient(User recipient);
    int countByRecipientAndSeenFalse(User jobSeeker);

    @Query("SELECT n FROM Notification n LEFT JOIN FETCH n.application a LEFT JOIN FETCH a.job j LEFT JOIN FETCH j.employer WHERE n.recipient = :recipient AND n.seen = false ORDER BY n.createdAt DESC")
    List<Notification> findByRecipientAndSeenFalseOrderByCreatedAtDesc(@Param("recipient") User recipient);
}
