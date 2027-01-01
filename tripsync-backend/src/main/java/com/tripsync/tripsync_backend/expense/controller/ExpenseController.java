package com.tripsync.tripsync_backend.expense.controller;

import com.tripsync.tripsync_backend.expense.dto.BalanceSummaryResponse;
import com.tripsync.tripsync_backend.expense.dto.CreateExpenseRequest;
import com.tripsync.tripsync_backend.expense.dto.ExpenseResponse;
import com.tripsync.tripsync_backend.expense.dto.MemberBalanceResponse;
import com.tripsync.tripsync_backend.expense.service.BalanceService;
import com.tripsync.tripsync_backend.expense.service.ExpenseService;
import com.tripsync.tripsync_backend.trip.repository.TripMemberRepository;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/trips/{tripId}")
public class ExpenseController {

    private final ExpenseService expenseService ;
    private final BalanceService balanceService ;
    private final UserRepository userRepository ;
    private final TripMemberRepository tripMemberRepository ;

    @GetMapping("/expenses")
    public List<ExpenseResponse> listExpenses(
            @PathVariable Long tripId,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        return expenseService.listExpenses(tripId, currentUser.getId());
    }

    @PostMapping("/expenses")
    public ResponseEntity<ExpenseResponse> createExpense(
            @PathVariable Long tripId,
            @Valid @RequestBody CreateExpenseRequest request,
            Authentication authentication){
        User currentUser = getCurrentUser(authentication);
        ExpenseResponse created = expenseService.createExpense(tripId, currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/expenses/{expenseId}")
    public ResponseEntity<Void> deleteExpense(
            @PathVariable Long tripId,
            @PathVariable Long expenseId,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        expenseService.deleteExpense(tripId, expenseId, currentUser.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/balances")
    public ResponseEntity<List<MemberBalanceResponse>> getBalances(
            @PathVariable Long tripId,
            Authentication authentication
    ){
        User currentUser = getCurrentUser(authentication);
        if (!tripMemberRepository.existsByTrip_IdAndUser_Id(tripId, currentUser.getId())){
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(balanceService.getBalances(tripId));
    }

    @GetMapping("/balances/summary")
    public ResponseEntity<BalanceSummaryResponse> getBalanceSummary(
            @PathVariable Long tripId,
            Authentication authentication
    ) {
        User currentUser = getCurrentUser(authentication);
        if (!tripMemberRepository.existsByTrip_IdAndUser_Id(tripId, currentUser.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(balanceService.getBalanceSummary(tripId));
    }

    private User getCurrentUser(Authentication authentication){
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authenticated user not found"));
    }
}
