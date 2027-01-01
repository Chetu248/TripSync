package com.tripsync.tripsync_backend.notification.service;

import com.tripsync.tripsync_backend.notification.dto.NotificationResponse;
import com.tripsync.tripsync_backend.notification.entity.NotificationType;
import com.tripsync.tripsync_backend.notification.entity.TripNotification;
import com.tripsync.tripsync_backend.notification.repository.TripNotificationRepository;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TripNotificationService {

    private final TripNotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Transactional
    public void createNotification(User recipient, Trip trip, NotificationType type,
                                   String title, String message) {
        createNotification(recipient, trip, type, title, message, null, null);
    }

    @Transactional
    public void createNotification(User recipient, Trip trip, NotificationType type,
                                   String title, String message, String targetTab, String dedupeKey) {
        if (recipient == null || trip == null) {
            return;
        }
        if (dedupeKey != null && notificationRepository.existsByDedupeKey(dedupeKey)) {
            return;
        }
        TripNotification notification = new TripNotification();
        notification.setRecipient(recipient);
        notification.setTrip(trip);
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setTargetTab(targetTab);
        notification.setDedupeKey(dedupeKey);
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getMyNotifications(String email){
        User user = getUser(email);
        return notificationRepository.findAllByRecipient_IdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String email) {
        User user = getUser(email);
        return notificationRepository.countByRecipient_IdAndReadFalse(user.getId());
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, String email){
        User user = getUser(email);
        TripNotification notification = notificationRepository.findByIdAndRecipient_Id(notificationId, user.getId())
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        notification.setRead(true);
        return toResponse(notificationRepository.save(notification));
    }

    @Transactional
    public int markAllAsRead(String email) {
        User user = getUser(email);
        return notificationRepository.markAllReadForRecipient(user.getId());
    }

    private User getUser(String email){
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private NotificationResponse toResponse(TripNotification notification){
        return new NotificationResponse(
                notification.getId(),
                notification.getTrip().getId(),
                notification.getTrip().getTitle(),
                notification.getType(),
                notification.getTitle(),
                notification.getMessage(),
                notification.isRead(),
                notification.getTargetTab(),
                notification.getCreatedAt()
        );
    }
}
