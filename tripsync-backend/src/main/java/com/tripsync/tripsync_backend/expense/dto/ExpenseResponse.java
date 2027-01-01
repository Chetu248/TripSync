package com.tripsync.tripsync_backend.expense.dto;

import com.tripsync.tripsync_backend.expense.entity.ExpenseCategory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ExpenseResponse(
        Long id,
        Long tripId,
        Long paidById,
        String paidByName,
        String paidByAvatarUrl,
        String title,
        String description,
        ExpenseCategory category,
        BigDecimal amount,
        LocalDate expenseDate,
        LocalDateTime createdAt,
        List<ExpenseSplitDetail> splits
) {
    public record ExpenseSplitDetail(
            Long userId,
            String userName,
            BigDecimal shareAmount
    ) {
    }
}
