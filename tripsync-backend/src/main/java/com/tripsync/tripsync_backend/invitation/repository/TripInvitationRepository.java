package com.tripsync.tripsync_backend.invitation.repository;

import com.tripsync.tripsync_backend.invitation.entity.InvitationStatus;
import com.tripsync.tripsync_backend.invitation.entity.TripInvitation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.* ;

public interface TripInvitationRepository extends JpaRepository<TripInvitation , Long> {

    List<TripInvitation> findByInviteeEmailIgnoreCase(String inviteeEmail);
    List<TripInvitation> findByTripId(Long tripId);
    Optional<TripInvitation> findByIdAndInviteeEmailIgnoreCase(Long id, String inviteeEmail);
    Optional<TripInvitation>findByTokenHash(String tokenHash);
    boolean existsByTrip_IdAndInviteeEmailIgnoreCaseAndStatus(Long tripId,
                                                              String inviteeEmail,
                                                              InvitationStatus status);
}
