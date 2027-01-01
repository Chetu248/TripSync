package com.tripsync.tripsync_backend.notification.dto;

import com.tripsync.tripsync_backend.notification.entity.NotificationType;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Long tripId,
        String tripTitle,
        NotificationType type,
        String title,
        String message,
        boolean read,
        String targetTab,
        LocalDateTime createdAt
) {
}
