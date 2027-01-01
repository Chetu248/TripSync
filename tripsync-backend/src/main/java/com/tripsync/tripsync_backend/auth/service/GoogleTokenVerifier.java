package com.tripsync.tripsync_backend.auth.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Set;

@Slf4j
@Service
public class GoogleTokenVerifier {

    private static final Set<String> VALID_ISSUERS = Set.of(
            "https://accounts.google.com",
            "accounts.google.com"
    );

    private final RestClient restClient;
    private final String googleClientId;

    public GoogleTokenVerifier(@Value("${app.oauth.google.client-id:}") String googleClientId) {
        this.restClient = RestClient.create();
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
    }

    public boolean isConfigured() {
        return !googleClientId.isEmpty();
    }

    public String getClientId() {
        return googleClientId;
    }

    public VerifiedGoogleUser verify(String idToken) {
        if (!isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google Sign-In is not configured on this server"
            );
        }
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Google ID token is required");
        }

        Map<String, Object> payload;
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?id_token={idToken}", idToken)
                    .retrieve()
                    .body(Map.class);
            payload = response;
        } catch (RestClientException ex) {
            log.warn("Google ID token verification request failed");
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or expired Google sign-in token"
            );
        }

        if (payload == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Empty response from Google token verification");
        }

        String audience = asString(payload.get("aud"));
        String issuer = asString(payload.get("iss"));
        String sub = asString(payload.get("sub"));
        String email = asString(payload.get("email"));
        String emailVerified = asString(payload.get("email_verified"));
        String expStr = asString(payload.get("exp"));

        if (!googleClientId.equals(audience)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token audience mismatch");
        }
        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token issuer");
        }
        if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token is missing required user identity claims");
        }
        if (!"true".equalsIgnoreCase(emailVerified)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google account email is not verified");
        }
        if (expStr != null) {
            try {
                long expEpochSeconds = Long.parseLong(expStr);
                if (expEpochSeconds * 1000L <= System.currentTimeMillis()) {
                    throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google sign-in token has expired");
                }
            } catch (NumberFormatException ignored) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token expiration");
            }
        }

        String name = asString(payload.get("name"));
        if (name == null || name.isBlank()) {
            name = email.substring(0, email.indexOf('@'));
        }
        String picture = asString(payload.get("picture"));

        return new VerifiedGoogleUser(sub, email.toLowerCase(), name.trim(), picture);
    }

    private String asString(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    public record VerifiedGoogleUser(
            String providerId,
            String email,
            String fullName,
            String avatarUrl
    ) {
    }
}
