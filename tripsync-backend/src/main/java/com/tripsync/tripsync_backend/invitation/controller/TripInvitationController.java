package com.tripsync.tripsync_backend.invitation.controller;

import com.tripsync.tripsync_backend.invitation.dto.InvitationResponse;
import com.tripsync.tripsync_backend.invitation.dto.InviteMemberRequest;
import com.tripsync.tripsync_backend.invitation.service.TripInvitationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/trips/{tripId}/invitations")
public class TripInvitationController {
    private final TripInvitationService tripInvitationService;

    @GetMapping
    public List<InvitationResponse> listInvitations(
            @PathVariable Long tripId,
            Authentication authentication
    ) {
        return tripInvitationService.listTripInvitations(tripId, getAuthenticationEmail(authentication));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationResponse inviteMember(@PathVariable Long tripId,
                                           @Valid @RequestBody InviteMemberRequest request, Authentication authentication){
        return tripInvitationService.inviteMember(tripId,request,getAuthenticationEmail(authentication));
    }

    @PostMapping("/{invitationId}/resend")
    public InvitationResponse resendInvitation(
            @PathVariable Long tripId,
            @PathVariable Long invitationId,
            Authentication authentication
    ) {
        return tripInvitationService.resendInvitation(tripId, invitationId, getAuthenticationEmail(authentication));
    }

    @DeleteMapping("/{invitationId}")
    public InvitationResponse revokeInvitation(
            @PathVariable Long tripId,
            @PathVariable Long invitationId,
            Authentication authentication
    ) {
        return tripInvitationService.revokeInvitation(tripId, invitationId, getAuthenticationEmail(authentication));
    }

    @PostMapping("/accept")
    public InvitationResponse acceptInvitation(@PathVariable Long tripId, @RequestParam String token, Authentication authentication){
        InvitationResponse response = tripInvitationService.acceptInvitation(token,getAuthenticationEmail(authentication));
        if (!response.tripId().equals(tripId)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invitation does not belong to this trip");
        }
        return response;
    }

    @PostMapping("/reject")
    public InvitationResponse rejectInvitation(@PathVariable Long tripId,@RequestParam String token,Authentication authentication){
        InvitationResponse response = tripInvitationService.rejectInvitation(token,getAuthenticationEmail(authentication));
        if (!response.tripId().equals(tripId)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invitation does not belong to this trip");
        }
        return response;
    }

    private String getAuthenticationEmail(Authentication authentication){
        if (authentication==null||!authentication.isAuthenticated()){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Authentication is required");
        }
        return authentication.getName();
    }
}
