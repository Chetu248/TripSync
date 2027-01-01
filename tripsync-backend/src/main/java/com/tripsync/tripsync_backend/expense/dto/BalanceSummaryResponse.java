package com.tripsync.tripsync_backend.expense.dto;

import java.math.BigDecimal;
import java.util.List;

public record BalanceSummaryResponse(
        String currency,
        BigDecimal totalTripSpend,
        List<MemberBalanceResponse> members,
        List<SuggestedTransferResponse> suggestedTransfers
) {
}
