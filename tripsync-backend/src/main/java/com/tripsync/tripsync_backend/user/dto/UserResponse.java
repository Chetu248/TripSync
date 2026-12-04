package com.tripsync.tripsync_backend.user.dto;

import com.tripsync.tripsync_backend.user.entity.AccountStatus;
import com.tripsync.tripsync_backend.user.entity.Role;

public record UserResponse(
        Long id ,
        String fullName ,
        String email ,
        Role role ,
        AccountStatus status) {
}
