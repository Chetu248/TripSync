package com.tripsync.tripsync_backend.settlement.controller;

import com.tripsync.tripsync_backend.settlement.dto.CreateSettlementRequest;
import com.tripsync.tripsync_backend.settlement.dto.SettlementActionRequest;
import com.tripsync.tripsync_backend.settlement.dto.SettlementResponse;
import com.tripsync.tripsync_backend.settlement.service.SettlementService;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/trips/{tripId}/settlements")
public class SettlementController {

    private final UserRepository userRepository;
    private final SettlementService settlementService;

    @GetMapping
    public List<SettlementResponse> listSettlements(
            @PathVariable Long tripId,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        return settlementService.listSettlements(tripId, currentUser.getId());
    }

    @PostMapping
    public ResponseEntity<SettlementResponse> createSettlement(
            @PathVariable Long tripId,
            @Valid @RequestBody CreateSettlementRequest request,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        SettlementResponse response = settlementService.createSettlement(tripId, currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/{settlementId}/confirm")
    public SettlementResponse confirmSettlement(
            @PathVariable Long tripId,
            @PathVariable Long settlementId,
            @RequestBody(required = false) @Valid SettlementActionRequest request,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        String note = request != null ? request.note() : null;
        return settlementService.confirmSettlement(tripId, settlementId, currentUser.getId(), note);
    }

    @PostMapping("/{settlementId}/dispute")
    public SettlementResponse disputeSettlement(
            @PathVariable Long tripId,
            @PathVariable Long settlementId,
            @RequestBody(required = false) @Valid SettlementActionRequest request,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        String note = request != null ? request.note() : null;
        return settlementService.disputeSettlement(tripId, settlementId, currentUser.getId(), note);
    }

    @PostMapping("/{settlementId}/cancel")
    public SettlementResponse cancelSettlement(
            @PathVariable Long tripId,
            @PathVariable Long settlementId,
            @RequestBody(required = false) @Valid SettlementActionRequest request,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        String note = request != null ? request.note() : null;
        return settlementService.cancelSettlement(tripId, settlementId, currentUser.getId(), note);
    }

    private User getCurrentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authenticated user not found"));
    }
}
