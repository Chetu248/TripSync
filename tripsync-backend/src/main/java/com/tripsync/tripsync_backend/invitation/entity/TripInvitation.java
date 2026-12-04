package com.tripsync.tripsync_backend.invitation.entity;

import com.tripsync.tripsync_backend.common.entity.BaseEntity;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;
import com.tripsync.tripsync_backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "invitations")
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
}
