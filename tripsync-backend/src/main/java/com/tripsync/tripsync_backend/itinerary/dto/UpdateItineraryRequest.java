package com.tripsync.tripsync_backend.itinerary.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record UpdateItineraryRequest(

        @NotNull(message = "Itinerary date is required")
        LocalDate date,

        @Size(max=1000)
        String note) {
}
