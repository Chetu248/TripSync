package com.tripsync.tripsync_backend.auth.dto;

public record AuthConfigResponse(
        boolean googleOAuthEnabled,
        String googleClientId
) {
}
