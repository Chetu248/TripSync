package com.tripsync.tripsync_backend.settlement.repository;

import com.tripsync.tripsync_backend.settlement.entity.Settlement;
import com.tripsync.tripsync_backend.settlement.entity.SettlementStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SettlementRepository extends JpaRepository<Settlement , Long> {
    List<Settlement> findByTripId(Long tripId);
    List<Settlement> findByTripIdOrderBySettleAtDesc(Long tripId);
    List<Settlement> findByTripIdOrderByCreatedAtDesc(Long tripId);
    List<Settlement> findByTripIdAndStatus(Long tripId, SettlementStatus status);
    Optional<Settlement> findByIdAndTripId(Long id, Long tripId);
    Optional<Settlement> findByIdempotencyKey(String idempotencyKey);
    List<Settlement> findByTripIdAndPayerId(Long tripId, Long payerId);
    List<Settlement> findByTripIdAndPayeeId(Long tripId, Long payeeId);
}
