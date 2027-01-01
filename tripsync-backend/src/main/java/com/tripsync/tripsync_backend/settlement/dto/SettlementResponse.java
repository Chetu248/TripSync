package com.tripsync.tripsync_backend.settlement.dto;

import com.tripsync.tripsync_backend.settlement.entity.PaymentMethod;
import com.tripsync.tripsync_backend.settlement.entity.SettlementStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record SettlementResponse(
        Long id,
        Long tripId,
        Long payerId,
        String payerName,
        String payerAvatarUrl,
        Long payeeId,
        String payeeName,
        String payeeAvatarUrl,
        String payeeUpiId,
        BigDecimal amount,
        SettlementStatus status,
        PaymentMethod paymentMethod,
        String note,
        String disputeReason,
        Long initiatedById,
        String initiatedByName,
        Long confirmedById,
        String confirmedByName,
        LocalDateTime createdAt,
        LocalDateTime confirmedAt,
        LocalDateTime disputedAt,
        LocalDateTime cancelledAt,
        List<SettlementEventResponse> events
) {
}
