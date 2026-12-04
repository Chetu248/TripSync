package com.tripsync.tripsync_backend.trip.dto;

import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;
import jakarta.validation.constraints.NotNull;

public record UpdateMemberRoleRequest(
        @NotNull(message = "Member role is required")
        TripMemberRole role) {
}
