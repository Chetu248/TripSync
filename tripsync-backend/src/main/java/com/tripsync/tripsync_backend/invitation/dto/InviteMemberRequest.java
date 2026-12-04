package com.tripsync.tripsync_backend.invitation.dto;

import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;
import jakarta.validation.constraints.*;

public record InviteMemberRequest(
        @NotBlank(message = "Invitee email is required")
        @Email(message = "enter a valid email address")
        @Size(max = 150)
        String email,

        @NotNull(message = "Member role is required")
        TripMemberRole role) {
}
