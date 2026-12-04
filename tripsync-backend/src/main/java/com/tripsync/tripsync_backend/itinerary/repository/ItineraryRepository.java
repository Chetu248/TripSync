package com.tripsync.tripsync_backend.itinerary.repository;

import com.tripsync.tripsync_backend.itinerary.entity.Itinerary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.*;

public interface ItineraryRepository extends JpaRepository<Itinerary , Long> {
    List<Itinerary> findByTrip_IdOrderByItineraryDateAsc(Long tripId);
    Optional<Itinerary> findByTrip_IdAndItineraryDate(Long tripId, LocalDate itineraryDate);
    boolean existsByTrip_IdAndItineraryDate(Long tripId, LocalDate itineraryDate);
    boolean existsByTrip_IdAndItineraryDateAndIdNot(Long tripId,LocalDate itineraryDate, Long id);
}
