package com.tripsync.tripsync_backend.itinerary.repository;

import com.tripsync.tripsync_backend.itinerary.entity.Activity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.*;

public interface ActivityRepository extends JpaRepository<Activity , Long> {

    List<Activity> findByItineraryIdOrderByDisplayOrderAsc(Long itineraryId);
    Optional<Activity> findByIdAndItineraryId(Long id, Long itineraryId);
}
