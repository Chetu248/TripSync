package com.tripsync.tripsync_backend.invitation.controller;

import com.tripsync.tripsync_backend.invitation.dto.InvitationPreviewResponse;
import com.tripsync.tripsync_backend.invitation.service.TripInvitationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/invitations")
public class InvitationPreviewController {

    private final TripInvitationService tripInvitationService;

    @GetMapping("/preview")
    public InvitationPreviewResponse previewInvitation(@RequestParam String token) {
        return tripInvitationService.previewInvitation(token);
    }
}
