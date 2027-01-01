package com.tripsync.tripsync_backend.settlement.service;

import com.tripsync.tripsync_backend.notification.entity.NotificationType;
import com.tripsync.tripsync_backend.notification.service.TripNotificationService;
import com.tripsync.tripsync_backend.settlement.dto.CreateSettlementRequest;
import com.tripsync.tripsync_backend.settlement.dto.SettlementEventResponse;
import com.tripsync.tripsync_backend.settlement.dto.SettlementResponse;
import com.tripsync.tripsync_backend.settlement.entity.PaymentMethod;
import com.tripsync.tripsync_backend.settlement.entity.Settlement;
import com.tripsync.tripsync_backend.settlement.entity.SettlementEvent;
import com.tripsync.tripsync_backend.settlement.entity.SettlementStatus;
import com.tripsync.tripsync_backend.settlement.repository.SettlementEventRepository;
import com.tripsync.tripsync_backend.settlement.repository.SettlementRepository;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.trip.repository.TripMemberRepository;
import com.tripsync.tripsync_backend.trip.repository.TripRepository;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SettlementService {

    private final SettlementRepository settlementRepository;
    private final SettlementEventRepository settlementEventRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final UserRepository userRepository;
    private final TripNotificationService notificationService;

    @Transactional(readOnly = true)
    public List<SettlementResponse> listSettlements(Long tripId, Long actorId) {
        requireMembership(tripId, actorId);
        return settlementRepository.findByTripIdOrderByCreatedAtDesc(tripId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public SettlementResponse createSettlement(Long tripId, Long actorId, CreateSettlementRequest request) {
        // Idempotency protection: prevent duplicate submissions from double clicks / retries
        if (request.idempotencyKey() != null && !request.idempotencyKey().isBlank()) {
            Optional<Settlement> existing = settlementRepository.findByIdempotencyKey(request.idempotencyKey().trim());
            if (existing.isPresent()) {
                return toResponse(existing.get());
            }
        }

        boolean recordedByReceiver = Boolean.TRUE.equals(request.recordedByReceiver());
        Long payerId;
        Long payeeId;

        if (recordedByReceiver) {
            if (request.payerId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payer is required when recording received payment");
            }
            payerId = request.payerId();
            payeeId = actorId;
        } else {
            if (request.payeeId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Recipient (payee) is required");
            }
            payerId = actorId;
            payeeId = request.payeeId();
        }

        if (payerId.equals(payeeId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payer and payee cannot be the same user");
        }

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));

        requireMembership(tripId, payerId);
        requireMembership(tripId, payeeId);

        User actor = getUserById(actorId);
        User payer = getUserById(payerId);
        User payee = getUserById(payeeId);

        BigDecimal amount = request.amount().setScale(2, RoundingMode.HALF_UP);
        PaymentMethod method = request.paymentMethod() != null ? request.paymentMethod() : PaymentMethod.UPI;
        LocalDateTime now = LocalDateTime.now();

        Settlement settlement = new Settlement();
        settlement.setTrip(trip);
        settlement.setPayer(payer);
        settlement.setPayee(payee);
        settlement.setInitiatedBy(actor);
        settlement.setAmount(amount);
        settlement.setPaymentMethod(method);
        settlement.setNote(trimToNull(request.note()));
        settlement.setCreatedAt(now);
        settlement.setSettleAt(now);
        if (request.idempotencyKey() != null && !request.idempotencyKey().isBlank()) {
            settlement.setIdempotencyKey(request.idempotencyKey().trim());
        }

        if (recordedByReceiver) {
            // Receiver explicitly confirms they already received cash/payment outside the app
            settlement.setStatus(SettlementStatus.SETTLED);
            settlement.setConfirmedBy(actor);
            settlement.setConfirmedAt(now);
        } else {
            // IMPORTANT PAYMENT INTEGRITY:
            // Payer clicking "Mark as paid" NEVER auto-settles; receiver MUST confirm.
            settlement.setStatus(SettlementStatus.AWAITING_CONFIRMATION);
        }

        Settlement saved = settlementRepository.save(settlement);
        recordEvent(
                saved,
                actor,
                recordedByReceiver ? "RECORDED_AND_CONFIRMED" : "PAYMENT_MARKED_SENT",
                null,
                saved.getStatus(),
                saved.getNote()
        );

        if (recordedByReceiver) {
            notificationService.createNotification(
                    payer,
                    trip,
                    NotificationType.SETTLEMENT_CONFIRMED,
                    "Payment confirmed received",
                    payee.getFullName() + " confirmed receiving ₹" + amount + " (" + method + ") on " + trip.getTitle(),
                    "expenses",
                    "settlement-confirmed-" + saved.getId()
            );
        } else {
            notificationService.createNotification(
                    payee,
                    trip,
                    NotificationType.SETTLEMENT_REQUESTED,
                    "Payment awaiting your confirmation",
                    payer.getFullName() + " marked ₹" + amount + " paid via " + method + " on " + trip.getTitle() + ". Please confirm receipt.",
                    "expenses",
                    "settlement-requested-" + saved.getId()
            );
        }

        return toResponse(saved);
    }

    @Transactional
    public SettlementResponse confirmSettlement(Long tripId, Long settlementId, Long actorId, String note) {
        Settlement settlement = getSettlement(tripId, settlementId);
        requireMembership(tripId, actorId);

        if (!settlement.getPayee().getId().equals(actorId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the receiver can confirm this payment");
        }
        if (settlement.getStatus() == SettlementStatus.SETTLED) {
            return toResponse(settlement);
        }
        if (settlement.getStatus() != SettlementStatus.AWAITING_CONFIRMATION
                && settlement.getStatus() != SettlementStatus.DISPUTED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This settlement cannot be confirmed from state " + settlement.getStatus());
        }

        SettlementStatus previous = settlement.getStatus();
        User actor = getUserById(actorId);
        LocalDateTime now = LocalDateTime.now();

        settlement.setStatus(SettlementStatus.SETTLED);
        settlement.setConfirmedBy(actor);
        settlement.setConfirmedAt(now);
        settlement.setSettleAt(now);
        Settlement saved = settlementRepository.save(settlement);

        recordEvent(saved, actor, "CONFIRMED_RECEIVED", previous, SettlementStatus.SETTLED, trimToNull(note));

        notificationService.createNotification(
                saved.getPayer(),
                saved.getTrip(),
                NotificationType.SETTLEMENT_CONFIRMED,
                "Payment confirmed",
                actor.getFullName() + " confirmed receiving ₹" + saved.getAmount() + " on " + saved.getTrip().getTitle(),
                "expenses",
                "settlement-confirmed-" + saved.getId()
        );

        return toResponse(saved);
    }

    @Transactional
    public SettlementResponse disputeSettlement(Long tripId, Long settlementId, Long actorId, String reason) {
        Settlement settlement = getSettlement(tripId, settlementId);
        requireMembership(tripId, actorId);

        if (!settlement.getPayee().getId().equals(actorId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the receiver can dispute this payment");
        }
        if (settlement.getStatus() != SettlementStatus.AWAITING_CONFIRMATION) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only payments awaiting confirmation can be disputed");
        }

        SettlementStatus previous = settlement.getStatus();
        User actor = getUserById(actorId);
        String trimmedReason = trimToNull(reason);

        settlement.setStatus(SettlementStatus.DISPUTED);
        settlement.setDisputedBy(actor);
        settlement.setDisputedAt(LocalDateTime.now());
        settlement.setDisputeReason(trimmedReason != null ? trimmedReason : "Payment not received");
        Settlement saved = settlementRepository.save(settlement);

        recordEvent(saved, actor, "DISPUTED", previous, SettlementStatus.DISPUTED, saved.getDisputeReason());

        notificationService.createNotification(
                saved.getPayer(),
                saved.getTrip(),
                NotificationType.SETTLEMENT_DISPUTED,
                "Payment disputed",
                actor.getFullName() + " marked ₹" + saved.getAmount() + " as not received on " + saved.getTrip().getTitle()
                        + (trimmedReason != null ? ": " + trimmedReason : ""),
                "expenses",
                "settlement-disputed-" + saved.getId()
        );

        return toResponse(saved);
    }

    @Transactional
    public SettlementResponse cancelSettlement(Long tripId, Long settlementId, Long actorId, String note) {
        Settlement settlement = getSettlement(tripId, settlementId);
        requireMembership(tripId, actorId);

        boolean isPayer = settlement.getPayer().getId().equals(actorId);
        boolean isInitiator = settlement.getInitiatedBy() != null && settlement.getInitiatedBy().getId().equals(actorId);
        if (!isPayer && !isInitiator) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the payer can cancel this payment record");
        }
        if (settlement.getStatus() != SettlementStatus.PENDING
                && settlement.getStatus() != SettlementStatus.AWAITING_CONFIRMATION) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending or awaiting-confirmation settlements can be cancelled");
        }

        SettlementStatus previous = settlement.getStatus();
        User actor = getUserById(actorId);

        settlement.setStatus(SettlementStatus.CANCELLED);
        settlement.setCancelledBy(actor);
        settlement.setCancelledAt(LocalDateTime.now());
        Settlement saved = settlementRepository.save(settlement);

        recordEvent(saved, actor, "CANCELLED", previous, SettlementStatus.CANCELLED, trimToNull(note));

        notificationService.createNotification(
                saved.getPayee(),
                saved.getTrip(),
                NotificationType.SETTLEMENT_CANCELLED,
                "Payment record cancelled",
                actor.getFullName() + " cancelled a pending ₹" + saved.getAmount() + " payment record on " + saved.getTrip().getTitle(),
                "expenses",
                "settlement-cancelled-" + saved.getId()
        );

        return toResponse(saved);
    }

    private void recordEvent(Settlement settlement, User actor, String action,
                             SettlementStatus previousStatus, SettlementStatus newStatus, String note) {
        SettlementEvent event = new SettlementEvent();
        event.setSettlement(settlement);
        event.setActor(actor);
        event.setAction(action);
        event.setPreviousStatus(previousStatus);
        event.setNewStatus(newStatus);
        event.setNote(note);
        settlementEventRepository.save(event);
    }

    private Settlement getSettlement(Long tripId, Long settlementId) {
        return settlementRepository.findByIdAndTripId(settlementId, tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Settlement not found"));
    }

    private void requireMembership(Long tripId, Long userId) {
        if (!tripMemberRepository.existsByTrip_IdAndUser_Id(tripId, userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not a member of this trip");
        }
    }

    private User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private SettlementResponse toResponse(Settlement settlement) {
        List<SettlementEventResponse> events = settlementEventRepository
                .findBySettlementIdOrderByCreatedAtAsc(settlement.getId())
                .stream()
                .map(ev -> new SettlementEventResponse(
                        ev.getId(),
                        ev.getActor().getId(),
                        ev.getActor().getFullName(),
                        ev.getAction(),
                        ev.getPreviousStatus(),
                        ev.getNewStatus(),
                        ev.getNote(),
                        ev.getCreatedAt()
                ))
                .toList();

        return new SettlementResponse(
                settlement.getId(),
                settlement.getTrip().getId(),
                settlement.getPayer().getId(),
                settlement.getPayer().getFullName(),
                settlement.getPayer().getAvatarUrl(),
                settlement.getPayee().getId(),
                settlement.getPayee().getFullName(),
                settlement.getPayee().getAvatarUrl(),
                settlement.getPayee().getUpiId(),
                settlement.getAmount(),
                settlement.getStatus(),
                settlement.getPaymentMethod(),
                settlement.getNote(),
                settlement.getDisputeReason(),
                settlement.getInitiatedBy() != null ? settlement.getInitiatedBy().getId() : null,
                settlement.getInitiatedBy() != null ? settlement.getInitiatedBy().getFullName() : null,
                settlement.getConfirmedBy() != null ? settlement.getConfirmedBy().getId() : null,
                settlement.getConfirmedBy() != null ? settlement.getConfirmedBy().getFullName() : null,
                settlement.getCreatedAt(),
                settlement.getConfirmedAt(),
                settlement.getDisputedAt(),
                settlement.getCancelledAt(),
                events
        );
    }
}
