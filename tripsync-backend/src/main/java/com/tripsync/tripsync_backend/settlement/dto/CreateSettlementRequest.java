package com.tripsync.tripsync_backend.settlement.dto;

import com.tripsync.tripsync_backend.settlement.entity.PaymentMethod;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CreateSettlementRequest(
        Long payerId,

        Long payeeId,

        @NotNull
        @DecimalMin("0.01")
        @Digits(integer = 10, fraction = 2)
        BigDecimal amount,

        PaymentMethod paymentMethod,

        @Size(max = 500)
        String note,

        @Size(max = 120)
        String idempotencyKey,

        Boolean recordedByReceiver) {
}
