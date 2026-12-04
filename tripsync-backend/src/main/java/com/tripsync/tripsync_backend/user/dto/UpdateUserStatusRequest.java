package com.tripsync.tripsync_backend.user.dto;

import com.tripsync.tripsync_backend.user.entity.AccountStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateUserStatusRequest(
        @NotNull(message = "Account status is required")
        AccountStatus status) {
}
