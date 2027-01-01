package com.tripsync.tripsync_backend.trip.dto;

import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;

import java.time.LocalDateTime;

public record TripMemberResponse(
        Long userId ,
        String fullName ,
        String email ,
        TripMemberRole role ,
        LocalDateTime joinedAt,
        String avatarUrl,
        String upiId) {
}
