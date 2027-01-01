package com.tripsync.tripsync_backend.expense.service;

import com.tripsync.tripsync_backend.expense.dto.CreateExpenseRequest;
import com.tripsync.tripsync_backend.expense.dto.ExpenseResponse;
import com.tripsync.tripsync_backend.expense.dto.ExpenseSplitRequest;
import com.tripsync.tripsync_backend.expense.entity.Expense;
import com.tripsync.tripsync_backend.expense.entity.ExpenseSplit;
import com.tripsync.tripsync_backend.expense.repository.ExpenseRepository;
import com.tripsync.tripsync_backend.expense.repository.ExpenseSplitRepository;
import com.tripsync.tripsync_backend.notification.entity.NotificationType;
import com.tripsync.tripsync_backend.notification.service.TripNotificationService;
import com.tripsync.tripsync_backend.trip.entity.Trip;
import com.tripsync.tripsync_backend.trip.entity.TripMember;
import com.tripsync.tripsync_backend.trip.repository.TripMemberRepository;
import com.tripsync.tripsync_backend.trip.repository.TripRepository;
import com.tripsync.tripsync_backend.user.entity.User;
import com.tripsync.tripsync_backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository splitRepository;
    private final TripRepository tripRepository;
    private final TripMemberRepository tripMemberRepository;
    private final UserRepository userRepository;
    private final TripNotificationService notificationService;

    @Transactional(readOnly = true)
    public List<ExpenseResponse> listExpenses(Long tripId, Long actorId) {
        if (!tripMemberRepository.existsByTrip_IdAndUser_Id(tripId, actorId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this trip");
        }
        return expenseRepository.findByTripIdOrderByExpenseDateDesc(tripId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ExpenseResponse createExpense(Long tripId, Long paidByUserId, CreateExpenseRequest request){
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(()-> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));

        if (!tripMemberRepository.existsByTrip_IdAndUser_Id(tripId, paidByUserId)){
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Payment user is not a trip member");
        }

        BigDecimal splitTotal = BigDecimal.ZERO;
        Set<Long> userIds = new HashSet<>();

        for (ExpenseSplitRequest split: request.splits()){
            if (split.shareAmount().signum()<0){
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Split amount cannot be negative");
            }
            if (!userIds.add(split.userId())){
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate user in expense splits");
            }
            if (!tripMemberRepository.existsByTrip_IdAndUser_Id(tripId,split.userId())){
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Split user is not a trip member");
            }
            splitTotal = splitTotal.add(split.shareAmount());
        }

        BigDecimal normalizedAmount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (splitTotal.setScale(2, RoundingMode.HALF_UP).compareTo(normalizedAmount) != 0){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Split total must equal expense amount");
        }

        User paidBy = userRepository.findById(paidByUserId)
                .orElseThrow(()-> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Expense expense = new Expense();
        expense.setTrip(trip);
        expense.setPaidBy(paidBy);
        expense.setTitle(request.title().trim());
        expense.setDescription(request.description() != null ? request.description().trim() : null);
        expense.setCategory(request.category());
        expense.setAmount(normalizedAmount);
        expense.setExpenseDate(request.expenseDate());

        Expense savedExpense = expenseRepository.save(expense);

        for (ExpenseSplitRequest split: request.splits()){
            User splitUser = userRepository.findById(split.userId())
                    .orElseThrow(()-> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
            ExpenseSplit expenseSplit = new ExpenseSplit();
            expenseSplit.setExpense(savedExpense);
            expenseSplit.setUser(splitUser);
            expenseSplit.setShareAmount(split.shareAmount().setScale(2, RoundingMode.HALF_UP));
            splitRepository.save(expenseSplit);
        }

        // Notify other trip members about the newly added shared expense
        List<TripMember> members = tripMemberRepository.findByTrip_Id(tripId);
        for (TripMember member : members) {
            if (!member.getUser().getId().equals(paidByUserId)) {
                notificationService.createNotification(
                        member.getUser(),
                        trip,
                        NotificationType.EXPENSE_ADDED,
                        "New shared expense",
                        paidBy.getFullName() + " added \"" + savedExpense.getTitle() + "\" (₹" + normalizedAmount + ") to " + trip.getTitle(),
                        "expenses",
                        "expense-added-" + savedExpense.getId() + "-" + member.getUser().getId()
                );
            }
        }

        return toResponse(savedExpense);
    }

    @Transactional
    public void deleteExpense(Long tripId, Long expenseId, Long actorId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));
        Expense expense = expenseRepository.findByIdAndTripId(expenseId, tripId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Expense not found"));

        boolean isOwner = trip.getOwner() != null && trip.getOwner().getId().equals(actorId);
        boolean isCreator = expense.getPaidBy().getId().equals(actorId);
        if (!isOwner && !isCreator) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the expense creator or trip owner can delete this expense");
        }

        List<ExpenseSplit> splits = splitRepository.findByExpenseId(expenseId);
        splitRepository.deleteAll(splits);
        expenseRepository.delete(expense);
    }

    private ExpenseResponse toResponse(Expense expense) {
        List<ExpenseResponse.ExpenseSplitDetail> splits = splitRepository.findByExpenseId(expense.getId())
                .stream()
                .map(s -> new ExpenseResponse.ExpenseSplitDetail(
                        s.getUser().getId(),
                        s.getUser().getFullName(),
                        s.getShareAmount()
                ))
                .toList();

        return new ExpenseResponse(
                expense.getId(),
                expense.getTrip().getId(),
                expense.getPaidBy().getId(),
                expense.getPaidBy().getFullName(),
                expense.getPaidBy().getAvatarUrl(),
                expense.getTitle(),
                expense.getDescription(),
                expense.getCategory(),
                expense.getAmount(),
                expense.getExpenseDate(),
                expense.getCreatedAt(),
                splits
        );
    }
}
