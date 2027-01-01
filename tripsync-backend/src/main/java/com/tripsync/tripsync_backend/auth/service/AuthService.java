package com.tripsync.tripsync_backend.auth.service;

import com.tripsync.tripsync_backend.auth.dto.AuthConfigResponse;
import com.tripsync.tripsync_backend.auth.dto.AuthResponse;
import com.tripsync.tripsync_backend.auth.dto.LoginRequest;
import com.tripsync.tripsync_backend.auth.security.JwtService;
import com.tripsync.tripsync_backend.user.entity.AccountStatus;
import com.tripsync.tripsync_backend.user.entity.AuthProvider;
import com.tripsync.tripsync_backend.user.entity.Role;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager ;
    private final JwtService jwtService ;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final UserRepository userRepository;

    public AuthConfigResponse getAuthConfig() {
        boolean enabled = googleTokenVerifier.isConfigured();
        return new AuthConfigResponse(enabled, enabled ? googleTokenVerifier.getClientId() : null);
    }

    public AuthResponse login(LoginRequest request) {
        User existing = userRepository.findByEmailIgnoreCase(request.email().trim()).orElse(null);
        if (existing != null && (existing.getPasswordHash() == null || existing.getPasswordHash().isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "This account uses Google Sign-In. Please continue with Google."
            );
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.email().trim(),
                        request.password())) ;

        String token = jwtService.generateToken(authentication.getName()) ;

        return new AuthResponse(
                token ,
                "Bearer" ,
                jwtService.getExpirationSeconds()) ;
    }

    @Transactional
    public AuthResponse loginWithGoogle(String idToken) {
        GoogleTokenVerifier.VerifiedGoogleUser googleUser = googleTokenVerifier.verify(idToken);

        User user = userRepository.findByProviderId(googleUser.providerId())
                .orElseGet(() -> userRepository.findByEmailIgnoreCase(googleUser.email())
                        .map(existingUser -> linkGoogleAccount(existingUser, googleUser))
                        .orElseGet(() -> createGoogleUser(googleUser)));

        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account is disabled");
        }

        // Only populate avatar from Google when user does not already have one set.
        if ((user.getAvatarUrl() == null || user.getAvatarUrl().isBlank())
                && googleUser.avatarUrl() != null && !googleUser.avatarUrl().isBlank()) {
            user.setAvatarUrl(googleUser.avatarUrl());
            user = userRepository.save(user);
        }

        String token = jwtService.generateToken(user.getEmail());
        return new AuthResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds()
        );
    }

    private User linkGoogleAccount(User existingUser, GoogleTokenVerifier.VerifiedGoogleUser googleUser) {
        if (existingUser.getProviderId() != null && !existingUser.getProviderId().equals(googleUser.providerId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This email is already linked to a different Google account"
            );
        }
        existingUser.setProviderId(googleUser.providerId());
        if ((existingUser.getAvatarUrl() == null || existingUser.getAvatarUrl().isBlank())
                && googleUser.avatarUrl() != null && !googleUser.avatarUrl().isBlank()) {
            existingUser.setAvatarUrl(googleUser.avatarUrl());
        }
        return userRepository.save(existingUser);
    }

    private User createGoogleUser(GoogleTokenVerifier.VerifiedGoogleUser googleUser) {
        User newUser = new User();
        newUser.setFullName(googleUser.fullName());
        newUser.setEmail(googleUser.email());
        newUser.setPasswordHash(null);
        newUser.setAuthProvider(AuthProvider.GOOGLE);
        newUser.setProviderId(googleUser.providerId());
        newUser.setAvatarUrl(googleUser.avatarUrl());
        newUser.setRole(Role.USER);
        newUser.setStatus(AccountStatus.ACTIVE);
        return userRepository.save(newUser);
    }
}
