package com.tripsync.tripsync_backend.invitation.service;

import com.tripsync.tripsync_backend.invitation.dto.InvitationPreviewResponse;
import com.tripsync.tripsync_backend.invitation.dto.InvitationResponse;
import com.tripsync.tripsync_backend.invitation.dto.InviteMemberRequest;
import com.tripsync.tripsync_backend.invitation.entity.InvitationStatus;
import com.tripsync.tripsync_backend.invitation.entity.TripInvitation;
import com.tripsync.tripsync_backend.invitation.repository.TripInvitationRepository;
import com.tripsync.tripsync_backend.notification.entity.NotificationType;
import com.tripsync.tripsync_backend.notification.service.TripNotificationService;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.trip.entity.TripMember;
import com.tripsync.tripsync_backend.trip.entity.TripMemberRole;
import com.tripsync.tripsync_backend.trip.repository.TripMemberRepository;
import com.tripsync.tripsync_backend.trip.repository.TripRepository;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TripInvitationService {
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final TripInvitationRepository tripInvitationRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final UserRepository userRepository;
    private final InvitationEmailService emailService;
    private final TripNotificationService notificationService;

    @Value("${app.invitation.expiration-hours:48}")
    private int expirationHours;
    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional
    public InvitationResponse inviteMember(Long tripId,
                                           InviteMemberRequest request,
                                           String authenticatedEmail){
        User inviter = getUser(authenticatedEmail);
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Trip not found."));

        if (trip.getOwner()==null||!trip.getOwner().getId().equals(inviter.getId())){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the trip owner can invite members");
        }
        String inviteeEmail = request.email().trim().toLowerCase();
        if (inviteeEmail.equalsIgnoreCase(inviter.getEmail())){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"You cannot invite yourself");
        }
        if (request.role()== TripMemberRole.OWNER){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"OWNER role cannot be assigned through an invitation");
        }
        User existingUser = userRepository.findByEmailIgnoreCase(inviteeEmail)
                .orElse(null);
        if (existingUser!=null&&tripMemberRepository.existsByTrip_IdAndUser_Id(tripId,existingUser.getId())){
            throw new ResponseStatusException(HttpStatus.CONFLICT,"User is already a member of this trip");
        }
        boolean pendingInvitation = tripInvitationRepository.existsByTrip_IdAndInviteeEmailIgnoreCaseAndStatus(tripId,inviteeEmail, InvitationStatus.PENDING);
        if (pendingInvitation){
            throw new ResponseStatusException(HttpStatus.CONFLICT,"A pending invitation already exists for this email. You can resend or revoke it.");
        }
        String rawToken = generateToken();
        TripInvitation invitation = new TripInvitation();
        invitation.setTrip(trip);
        invitation.setInvitedBy(inviter);
        invitation.setInviteeEmail(inviteeEmail);
        invitation.setProposedRole(request.role());
        invitation.setStatus(InvitationStatus.PENDING);
        invitation.setExpiresAt(LocalDateTime.now().plusHours(expirationHours));
        invitation.setTokenHash(hashToken(rawToken));

        InvitationEmailService.EmailSendResult sendResult = emailService.sendInvitation(
                inviteeEmail,
                trip.getId(),
                trip.getTitle(),
                trip.getDestination(),
                trip.getStartDate(),
                trip.getEndDate(),
                inviter.getFullName(),
                rawToken
        );
        invitation.setEmailDeliveryStatus(sendResult.status());
        invitation.setProviderMessageId(sendResult.providerMessageId());
        invitation.setLastEmailError(sendResult.errorMessage());
        invitation.setLastSentAt(LocalDateTime.now());
        invitation.setSendCount(1);

        TripInvitation savedInvitation = tripInvitationRepository.save(invitation);
        if (existingUser!=null){
            notificationService.createNotification(
                    existingUser,
                    trip,
                    NotificationType.INVITATION_RECEIVED,
                    "New trip invitation",
                    inviter.getFullName() + " invited you to join " + trip.getTitle()
            );
        }
        return toResponse(savedInvitation);
    }

    @Transactional(readOnly = true)
    public List<InvitationResponse> listTripInvitations(Long tripId, String authenticatedEmail) {
        User actor = getUser(authenticatedEmail);
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found."));
        if (trip.getOwner() == null || !trip.getOwner().getId().equals(actor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the trip owner can view invitations");
        }
        return tripInvitationRepository.findByTripId(tripId).stream()
                .sorted(Comparator.comparing(TripInvitation::getCreatedAt).reversed())
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public InvitationResponse resendInvitation(Long tripId, Long invitationId, String authenticatedEmail) {
        User actor = getUser(authenticatedEmail);
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found."));
        if (trip.getOwner() == null || !trip.getOwner().getId().equals(actor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the trip owner can resend invitations");
        }
        TripInvitation invitation = tripInvitationRepository.findById(invitationId)
                .filter(inv -> inv.getTrip().getId().equals(tripId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found"));
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending invitations can be resent");
        }
        if (invitation.getLastSentAt() != null
                && invitation.getLastSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait a minute before resending this invitation");
        }

        String rawToken = generateToken();
        invitation.setTokenHash(hashToken(rawToken));
        invitation.setExpiresAt(LocalDateTime.now().plusHours(expirationHours));

        InvitationEmailService.EmailSendResult sendResult = emailService.sendInvitation(
                invitation.getInviteeEmail(),
                trip.getId(),
                trip.getTitle(),
                trip.getDestination(),
                trip.getStartDate(),
                trip.getEndDate(),
                actor.getFullName(),
                rawToken
        );
        invitation.setEmailDeliveryStatus(sendResult.status());
        invitation.setProviderMessageId(sendResult.providerMessageId());
        invitation.setLastEmailError(sendResult.errorMessage());
        invitation.setLastSentAt(LocalDateTime.now());
        invitation.setSendCount(invitation.getSendCount() + 1);
        return toResponse(tripInvitationRepository.save(invitation));
    }

    @Transactional
    public InvitationResponse revokeInvitation(Long tripId, Long invitationId, String authenticatedEmail) {
        User actor = getUser(authenticatedEmail);
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found."));
        if (trip.getOwner() == null || !trip.getOwner().getId().equals(actor.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the trip owner can revoke invitations");
        }
        TripInvitation invitation = tripInvitationRepository.findById(invitationId)
                .filter(inv -> inv.getTrip().getId().equals(tripId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invitation not found"));
        if (invitation.getStatus() != InvitationStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending invitations can be revoked");
        }
        invitation.setStatus(InvitationStatus.CANCELLED);
        invitation.setTokenHash(null);
        return toResponse(tripInvitationRepository.save(invitation));
    }

    @Transactional(readOnly = true)
    public InvitationPreviewResponse previewInvitation(String token) {
        TripInvitation invitation = getInvitationByToken(token);
        boolean expired = !invitation.getExpiresAt().isAfter(LocalDateTime.now());
        boolean actionable = invitation.getStatus() == InvitationStatus.PENDING && !expired;
        return new InvitationPreviewResponse(
                invitation.getTrip().getId(),
                invitation.getTrip().getTitle(),
                invitation.getInvitedBy().getFullName(),
                maskEmail(invitation.getInviteeEmail()),
                invitation.getProposedRole(),
                invitation.getStatus(),
                invitation.getExpiresAt(),
                expired,
                actionable
        );
    }

    @Transactional
    public InvitationResponse acceptInvitation(String token, String authenticatedEmail){
        User user = getUser(authenticatedEmail);
        TripInvitation invitation = getInvitationByToken(token);
        if (!invitation.getInviteeEmail().equalsIgnoreCase(user.getEmail())){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"This invitation was sent to a different email address");
        }
        Trip trip = invitation.getTrip();
        if (invitation.getStatus() == InvitationStatus.ACCEPTED
                && tripMemberRepository.existsByTrip_IdAndUser_Id(trip.getId(), user.getId())) {
            return toResponse(invitation);
        }
        validateInvitation(invitation,user);
        if (tripMemberRepository.existsByTrip_IdAndUser_Id(trip.getId(),user.getId())){
            invitation.setStatus(InvitationStatus.ACCEPTED);
            return toResponse(tripInvitationRepository.save(invitation));
        }
        TripMember member = new TripMember();
        member.setTrip(trip);
        member.setUser(user);
        member.setRole(invitation.getProposedRole());
        member.setJoinedAt(LocalDateTime.now());
        tripMemberRepository.save(member);
        invitation.setStatus(InvitationStatus.ACCEPTED);
        TripInvitation savedInvitation= tripInvitationRepository.save(invitation);
        notificationService.createNotification(
                trip.getOwner(),
                trip,
                NotificationType.INVITATION_ACCEPTED,
                "Invitation accepted",
                user.getFullName() + " joined " + trip.getTitle()
        );
        return toResponse(savedInvitation);
    }

    @Transactional
    public InvitationResponse rejectInvitation(String token, String authenticatedEmail){
        User user = getUser(authenticatedEmail);
        TripInvitation invitation = getInvitationByToken(token);
        validateInvitation(invitation,user);
        invitation.setStatus(InvitationStatus.REJECTED);
        Trip trip = invitation.getTrip();
        TripInvitation savedInvitation= tripInvitationRepository.save(invitation);
        notificationService.createNotification(
                trip.getOwner(),
                trip,
                NotificationType.INVITATION_REJECTED,
                "Invitation declined",
                user.getFullName() + " declined the invitation to " + trip.getTitle()
        );
        return toResponse(savedInvitation);
    }

    private User getUser(String email){
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(()->
                        new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));
    }

    private TripInvitation getInvitationByToken(String token){
        if (token==null||token.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invitation token is required");
        }
        String tokenHash = hashToken(token.trim());
        return tripInvitationRepository.findByTokenHash(tokenHash).orElseThrow(()->
                new ResponseStatusException(HttpStatus.NOT_FOUND,"This invitation link is invalid or has been revoked"));
    }

    private void validateInvitation(TripInvitation invitation,User user){
        if (!invitation.getInviteeEmail().equalsIgnoreCase(user.getEmail())){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"This invitation belongs to another email address");
        }
        if (invitation.getStatus() == InvitationStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.GONE, "This invitation has been revoked");
        }
        if (invitation.getStatus()!=InvitationStatus.PENDING){
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Invitation has already been processed");
        }
        if (!invitation.getExpiresAt().isAfter(LocalDateTime.now())){
            throw new ResponseStatusException(HttpStatus.GONE,"Invitation has expired");
        }
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "";
        int at = email.indexOf('@');
        String local = email.substring(0, at);
        String domain = email.substring(at);
        if (local.length() <= 2) return local.charAt(0) + "*" + domain;
        return local.substring(0, 2) + "***" + domain;
    }

    private String generateToken(){
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashToken(String token){
        try{
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash= digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        }catch (NoSuchAlgorithmException exception){
            throw new IllegalStateException("SHA-256 algorithm is unavailable",exception);
        }
    }

    private InvitationResponse toResponse(TripInvitation invitation){
        return new InvitationResponse(
                invitation.getId(),
                invitation.getTrip().getId(),
                invitation.getInviteeEmail(),
                invitation.getProposedRole(),
                invitation.getStatus(),
                invitation.getExpiresAt(),
                invitation.getEmailDeliveryStatus(),
                invitation.getLastEmailError(),
                invitation.getLastSentAt()
        );
    }
}
