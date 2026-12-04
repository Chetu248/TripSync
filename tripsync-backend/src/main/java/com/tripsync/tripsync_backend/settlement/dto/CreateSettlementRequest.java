package com.tripsync.tripsync_backend.settlement.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CreateSettlementRequest(
        @NotNull
        Long payeeId ,

        @NotNull
        @DecimalMin("0.01")
        @Digits(integer = 10,fraction = 2)
        BigDecimal amount ,

        @Size(max = 500)
        String note) {
}
