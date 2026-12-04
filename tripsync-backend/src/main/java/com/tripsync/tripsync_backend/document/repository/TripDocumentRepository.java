package com.tripsync.tripsync_backend.document.repository;

import com.tripsync.tripsync_backend.document.entity.TripDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.* ;

public interface TripDocumentRepository extends JpaRepository<TripDocument , Long> {
    List<TripDocument> findAllByTrip_IdOrderByCreatedAtDesc(Long tripId);

    Optional<TripDocument> findByIdAndTrip_Id(Long id,Long tripId);
}
