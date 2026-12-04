package com.tripsync.tripsync_backend.expense.repository;

import com.tripsync.tripsync_backend.expense.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.* ;

public interface ExpenseRepository extends JpaRepository<Expense , Long> {

    List<Expense> findByTripIdOrderByExpenseDateDesc(Long tripId);
    Optional<Expense> findByIdAndTripId(Long id, Long tripId);
    List<Expense> findByPaidByIdAndTripId(Long userId, Long tripId);
}
