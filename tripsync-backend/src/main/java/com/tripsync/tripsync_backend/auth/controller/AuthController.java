package com.tripsync.tripsync_backend.auth.controller;

import com.tripsync.tripsync_backend.auth.dto.AuthConfigResponse;
import com.tripsync.tripsync_backend.auth.dto.AuthResponse;
import com.tripsync.tripsync_backend.auth.dto.GoogleOAuthRequest;
import com.tripsync.tripsync_backend.auth.dto.LoginRequest;
import com.tripsync.tripsync_backend.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService ;

    @GetMapping("/config")
    public AuthConfigResponse getConfig() {
        return authService.getAuthConfig();
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request){
        try{
            AuthResponse response = authService.login(request);
            return ResponseEntity.ok(response);
        }catch(AuthenticationException ex){
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid email or password, or account is disabled");
        }
    }

    @PostMapping("/oauth/google")
    public ResponseEntity<AuthResponse> loginWithGoogle(@Valid @RequestBody GoogleOAuthRequest request) {
        return ResponseEntity.ok(authService.loginWithGoogle(request.idToken()));
    }
}
