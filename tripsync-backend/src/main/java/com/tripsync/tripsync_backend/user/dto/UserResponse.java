package com.tripsync.tripsync_backend.user.dto;

import com.tripsync.tripsync_backend.user.entity.AccountStatus;
import com.tripsync.tripsync_backend.user.entity.AuthProvider;
import com.tripsync.tripsync_backend.user.entity.Role;

public record UserResponse(
        Long id ,
        String fullName ,
        String email ,
        Role role ,
        AccountStatus status,
        AuthProvider authProvider,
        String avatarUrl,
        String upiId,
        boolean hasPassword) {

    public UserResponse(Long id, String fullName, String email, Role role, AccountStatus status) {
        this(id, fullName, email, role, status, AuthProvider.LOCAL, null, null, true);
    }
}
