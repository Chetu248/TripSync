package com.tripsync.tripsync_backend.settlement.dto;

import com.tripsync.tripsync_backend.settlement.entity.SettlementStatus;

import java.time.LocalDateTime;

public record SettlementEventResponse(
        Long id,
        Long actorId,
        String actorName,
        String action,
        SettlementStatus previousStatus,
        SettlementStatus newStatus,
        String note,
        LocalDateTime createdAt
) {
}
