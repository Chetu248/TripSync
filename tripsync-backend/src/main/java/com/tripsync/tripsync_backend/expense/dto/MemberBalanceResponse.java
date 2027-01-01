package com.tripsync.tripsync_backend.expense.dto;

import java.math.BigDecimal;

public record MemberBalanceResponse(
        Long userId,
        String fullName,
        String avatarUrl,
        String upiId,
        BigDecimal totalPaid,
        BigDecimal totalShare,
        BigDecimal settlementsSent,
        BigDecimal settlementsReceived,
        BigDecimal netBalance) {
}
