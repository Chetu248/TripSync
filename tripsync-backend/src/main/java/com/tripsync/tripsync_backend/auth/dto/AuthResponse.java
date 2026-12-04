package com.tripsync.tripsync_backend.auth.dto;

public record AuthResponse(
        String accessToken ,
        String tokenType ,
        Long expiresIn) {
}
