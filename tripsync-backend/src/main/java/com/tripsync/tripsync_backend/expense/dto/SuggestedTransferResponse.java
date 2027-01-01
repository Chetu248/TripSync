package com.tripsync.tripsync_backend.expense.dto;

import java.math.BigDecimal;

public record SuggestedTransferResponse(
        Long fromUserId,
        String fromUserName,
        String fromAvatarUrl,
        Long toUserId,
        String toUserName,
        String toAvatarUrl,
        String toUpiId,
        BigDecimal amount
) {
}
