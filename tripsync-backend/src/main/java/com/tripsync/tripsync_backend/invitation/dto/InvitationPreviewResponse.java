package com.tripsync.tripsync_backend.invitation.dto;

import com.tripsync.tripsync_backend.invitation.entity.InvitationStatus;
import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;

import java.time.LocalDateTime;

public record InvitationPreviewResponse(
        Long tripId,
        String tripTitle,
        String inviterName,
        String inviteeEmailMasked,
        TripMemberRole proposedRole,
        InvitationStatus status,
        LocalDateTime expiresAt,
        boolean expired,
        boolean actionable
) {
}
