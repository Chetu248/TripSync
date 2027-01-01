package com.tripsync.tripsync_backend.settlement.dto;

import jakarta.validation.constraints.Size;

public record SettlementActionRequest(
        @Size(max = 500)
        String note
) {
}
