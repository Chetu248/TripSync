package com.tripsync.tripsync_backend.expense.service;

import com.tripsync.tripsync_backend.expense.dto.BalanceSummaryResponse;
import com.tripsync.tripsync_backend.expense.dto.MemberBalanceResponse;
import com.tripsync.tripsync_backend.expense.dto.SuggestedTransferResponse;
import com.tripsync.tripsync_backend.expense.entity.Expense;
import com.tripsync.tripsync_backend.expense.entity.ExpenseSplit;
import com.tripsync.tripsync_backend.expense.repository.ExpenseRepository;
import com.tripsync.tripsync_backend.expense.repository.ExpenseSplitRepository;
import com.tripsync.tripsync_backend.settlement.entity.Settlement;
import com.tripsync.tripsync_backend.settlement.entity.SettlementStatus;
import com.tripsync.tripsync_backend.settlement.repository.SettlementRepository;
import com.tripsync.tripsync_backend.trip.entity.TripMember;
import com.tripsync.tripsync_backend.trip.repository.TripMemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BalanceService {

    private static final BigDecimal EPSILON = new BigDecimal("0.01");

    private final TripMemberRepository tripMemberRepository;
    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository splitRepository;
    private final SettlementRepository settlementRepository;

    @Transactional(readOnly = true)
    public List<MemberBalanceResponse> getBalances(Long tripId){
        List<TripMember> members = tripMemberRepository.findByTrip_Id(tripId);
        List<Expense> expenses = expenseRepository.findByTripIdOrderByExpenseDateDesc(tripId);
        // Only SETTLED (receiver-confirmed) settlements impact member balances.
        List<Settlement> confirmedSettlements = settlementRepository.findByTripIdAndStatus(tripId, SettlementStatus.SETTLED);

        List<MemberBalanceResponse> results = new ArrayList<>();
        for (TripMember member : members){
            Long userId = member.getUser().getId();
            BigDecimal totalPaid = expenses.stream()
                    .filter(e -> e.getPaidBy().getId().equals(userId))
                    .map(Expense::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            List<ExpenseSplit> splits = splitRepository.findByExpenseTripIdAndUserId(tripId, userId);
            BigDecimal totalShare = splits.stream()
                    .map(ExpenseSplit::getShareAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal settlementsSent = confirmedSettlements.stream()
                    .filter(s -> s.getPayer().getId().equals(userId))
                    .map(Settlement::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal settlementReceived = confirmedSettlements.stream()
                    .filter(s -> s.getPayee().getId().equals(userId))
                    .map(Settlement::getAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(2, RoundingMode.HALF_UP);

            // Net Balance = Paid Amount - Share Amount + Confirmed Settlements Sent - Confirmed Settlements Received
            BigDecimal netBalance = totalPaid
                    .subtract(totalShare)
                    .add(settlementsSent)
                    .subtract(settlementReceived)
                    .setScale(2, RoundingMode.HALF_UP);

            results.add(new MemberBalanceResponse(
                    userId,
                    member.getUser().getFullName(),
                    member.getUser().getAvatarUrl(),
                    member.getUser().getUpiId(),
                    totalPaid,
                    totalShare,
                    settlementsSent,
                    settlementReceived,
                    netBalance
            ));
        }
        return results;
    }

    @Transactional(readOnly = true)
    public BalanceSummaryResponse getBalanceSummary(Long tripId) {
        List<MemberBalanceResponse> members = getBalances(tripId);
        List<Expense> expenses = expenseRepository.findByTripIdOrderByExpenseDateDesc(tripId);
        BigDecimal totalSpend = expenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        List<SuggestedTransferResponse> transfers = simplifyDebts(members);
        return new BalanceSummaryResponse("INR", totalSpend, members, transfers);
    }

    /**
     * Greedy debt simplification algorithm: matches largest debtor with largest creditor
     * to minimize the number of payments while preserving exact net balances.
     * Never modifies underlying expense or settlement records.
     */
    public List<SuggestedTransferResponse> simplifyDebts(List<MemberBalanceResponse> balances) {
        List<MutableBalance> debtors = new ArrayList<>();
        List<MutableBalance> creditors = new ArrayList<>();

        for (MemberBalanceResponse b : balances) {
            if (b.netBalance().compareTo(EPSILON.negate()) < 0) {
                debtors.add(new MutableBalance(b, b.netBalance().abs()));
            } else if (b.netBalance().compareTo(EPSILON) > 0) {
                creditors.add(new MutableBalance(b, b.netBalance()));
            }
        }

        debtors.sort(Comparator.comparing((MutableBalance m) -> m.remaining).reversed());
        creditors.sort(Comparator.comparing((MutableBalance m) -> m.remaining).reversed());

        List<SuggestedTransferResponse> transfers = new ArrayList<>();
        int d = 0;
        int c = 0;
        while (d < debtors.size() && c < creditors.size()) {
            MutableBalance debtor = debtors.get(d);
            MutableBalance creditor = creditors.get(c);
            BigDecimal amount = debtor.remaining.min(creditor.remaining).setScale(2, RoundingMode.HALF_UP);

            if (amount.compareTo(EPSILON) >= 0) {
                transfers.add(new SuggestedTransferResponse(
                        debtor.member.userId(),
                        debtor.member.fullName(),
                        debtor.member.avatarUrl(),
                        creditor.member.userId(),
                        creditor.member.fullName(),
                        creditor.member.avatarUrl(),
                        creditor.member.upiId(),
                        amount
                ));
            }

            debtor.remaining = debtor.remaining.subtract(amount);
            creditor.remaining = creditor.remaining.subtract(amount);

            if (debtor.remaining.compareTo(EPSILON) < 0) {
                d++;
            }
            if (creditor.remaining.compareTo(EPSILON) < 0) {
                c++;
            }
        }
        return transfers;
    }

    private static final class MutableBalance {
        final MemberBalanceResponse member;
        BigDecimal remaining;

        MutableBalance(MemberBalanceResponse member, BigDecimal remaining) {
            this.member = member;
            this.remaining = remaining;
        }
    }
}
