package com.tripsync.tripsync_backend.notification.repository;

import com.tripsync.tripsync_backend.notification.entity.TripNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.*;

public interface TripNotificationRepository extends JpaRepository<TripNotification , Long> {

    List<TripNotification> findAllByRecipient_IdOrderByCreatedAtDesc(Long recipientId);
    Optional<TripNotification> findByIdAndRecipient_Id(Long notificationId,Long recipientId);
}
