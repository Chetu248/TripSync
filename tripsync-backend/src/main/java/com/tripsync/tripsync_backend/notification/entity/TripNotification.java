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
@Table(name = "notifications")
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
}