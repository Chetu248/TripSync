package com.tripsync.tripsync_backend.notification.entity;

import com.tripsync.tripsync_backend.common.entity.BaseEntity;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "notifications", indexes = {
        @Index(name = "idx_notifications_recipient_read", columnList = "recipient_id, is_read"),
        @Index(name = "idx_notifications_recipient_created", columnList = "recipient_id, created_at")
})
public class TripNotification extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name = "recipient_id",nullable = false)
    private User recipient;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name = "trip_id",nullable = false)
    private Trip trip;

    @Enumerated(EnumType.STRING)
    @Column(name = "notification_type",nullable = false,length = 40)
    private NotificationType type;

    @Column(nullable = false,length = 150)
    private String title;

    @Column(nullable = false,length = 1000)
    private String message;

    @Column(name = "is_read",nullable = false)
    private boolean read = false;

    @Column(name = "target_tab", length = 40)
    private String targetTab;

    @Column(name = "dedupe_key", length = 120, unique = true)
    private String dedupeKey;
}
