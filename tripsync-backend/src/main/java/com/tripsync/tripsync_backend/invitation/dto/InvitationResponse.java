package com.tripsync.tripsync_backend.invitation.dto;

import com.tripsync.tripsync_backend.invitation.entity.EmailDeliveryStatus;
import com.tripsync.tripsync_backend.invitation.entity.InvitationStatus;
import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;

import java.time.LocalDateTime;

public record InvitationResponse(
        Long invitationId,
        Long tripId,
        String inviteeEmail,
        TripMemberRole proposedRole,
        InvitationStatus status,
        LocalDateTime expiresAt,
        EmailDeliveryStatus emailDeliveryStatus,
        String emailError,
        LocalDateTime lastSentAt
) {
}
