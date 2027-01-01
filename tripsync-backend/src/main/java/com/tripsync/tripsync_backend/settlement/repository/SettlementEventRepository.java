package com.tripsync.tripsync_backend.settlement.repository;

import com.tripsync.tripsync_backend.settlement.entity.SettlementEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SettlementEventRepository extends JpaRepository<SettlementEvent, Long> {
    List<SettlementEvent> findBySettlementIdOrderByCreatedAtAsc(Long settlementId);
}
