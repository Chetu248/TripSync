package com.tripsync.tripsync_backend.invitation.entity;

import com.tripsync.tripsync_backend.common.entity.BaseEntity;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;
import com.tripsync.tripsync_backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "invitations", indexes = {
        @Index(name = "idx_invitations_trip_status", columnList = "trip_id, status"),
        @Index(name = "idx_invitations_email_status", columnList = "invitee_email, status")
})
public class TripInvitation extends BaseEntity {

    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    private Long id ;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name="trip_id",nullable = false)
    private Trip trip ;

    @ManyToOne(fetch = FetchType.LAZY,optional = false)
    @JoinColumn(name="invited_by_id",nullable = false)
    private User invitedBy ;

    @Column(name = "invitee_email",nullable = false,length = 150)
    private String inviteeEmail ;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false,length = 20)
    private TripMemberRole proposedRole = TripMemberRole.VIEWER ;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false,length = 20)
    private InvitationStatus status = InvitationStatus.PENDING ;

    @Column(name="expires_at",nullable = false)
    private LocalDateTime expiresAt ;

    @Column(name="token_hash",unique = true,length = 64)
    private String tokenHash ;

    @Enumerated(EnumType.STRING)
    @Column(name = "email_delivery_status", length = 24)
    private EmailDeliveryStatus emailDeliveryStatus = EmailDeliveryStatus.NOT_CONFIGURED;

    @Column(name = "provider_message_id", length = 120)
    private String providerMessageId;

    @Column(name = "last_email_error", length = 500)
    private String lastEmailError;

    @Column(name = "last_sent_at")
    private LocalDateTime lastSentAt;

    @Column(name = "send_count", nullable = false)
    private int sendCount = 0;
}
