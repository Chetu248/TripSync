package com.tripsync.tripsync_backend.user.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(min = 1, max = 100, message = "Full name must be between 1 and 100 characters")
        String fullName,

        @Size(max = 100, message = "UPI ID cannot exceed 100 characters")
        @Pattern(
                regexp = "^$|^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$",
                message = "Enter a valid UPI ID (for example: name@okicici or 9876543210@ybl)"
        )
        String upiId,

        @Size(max = 500, message = "Avatar URL cannot exceed 500 characters")
        String avatarUrl
) {
}
