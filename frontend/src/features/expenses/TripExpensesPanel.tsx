import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Receipt,
  Smartphone,
  Trash2,
  Wallet,
  XCircle,
} from 'lucide-react';
import { expenseService } from '@/services/expense.service';
import { settlementService } from '@/services/settlement.service';
import { SuggestedTransferResponse } from '@/types/expense.types';
import { SettlementResponse, SettlementStatus } from '@/types/settlement.types';
import { TripMemberResponse } from '@/types/trip.types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { UpiPayModal } from './UpiPayModal';
import { AddSettlementModal } from './AddSettlementModal';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

interface TripExpensesPanelProps {
  tripId: number;
  tripTitle: string;
  members: TripMemberResponse[];
  currentUserId?: number;
  isOwner: boolean;
  canEdit: boolean;
  onOpenAddExpense: () => void;
}

function statusBadgeVariant(status: SettlementStatus) {
  switch (status) {
    case 'SETTLED':
      return 'emerald';
    case 'AWAITING_CONFIRMATION':
      return 'coral';
    case 'DISPUTED':
      return 'rose';
    case 'CANCELLED':
      return 'navy';
    default:
      return 'default';
  }
}

function statusLabel(status: SettlementStatus) {
  switch (status) {
    case 'AWAITING_CONFIRMATION':
      return 'Awaiting confirmation';
    case 'SETTLED':
      return 'Settled';
    case 'DISPUTED':
      return 'Disputed';
    case 'CANCELLED':
      return 'Cancelled';
    default:
      return 'Pending';
  }
}

export const TripExpensesPanel = ({
  tripId,
  tripTitle,
  members,
  currentUserId,
  isOwner,
  canEdit,
  onOpenAddExpense,
}: TripExpensesPanelProps) => {
  const queryClient = useQueryClient();

  const [upiTarget, setUpiTarget] = useState<SuggestedTransferResponse | null>(null);
  const [settlementModalState, setSettlementModalState] = useState<{
    open: boolean;
    mode: 'payer' | 'receiver';
    counterpartyId?: number;
    amount?: number;
  }>({ open: false, mode: 'payer' });
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null);
  const [deleteExpenseId, setDeleteExpenseId] = useState<number | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<SettlementResponse | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SettlementResponse | null>(null);
  const [disputeTarget, setDisputeTarget] = useState<SettlementResponse | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const summaryQuery = useQuery({
    queryKey: ['balance-summary', tripId],
    queryFn: () => expenseService.getBalanceSummary(tripId),
  });

  const expensesQuery = useQuery({
    queryKey: ['expenses', tripId],
    queryFn: () => expenseService.listExpenses(tripId),
  });

  const settlementsQuery = useQuery({
    queryKey: ['settlements', tripId],
    queryFn: () => settlementService.listSettlements(tripId),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['balances', tripId] });
    queryClient.invalidateQueries({ queryKey: ['balance-summary', tripId] });
    queryClient.invalidateQueries({ queryKey: ['settlements', tripId] });
    queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId: number) => expenseService.deleteExpense(tripId, expenseId),
    onSuccess: () => {
      invalidateAll();
      setDeleteExpenseId(null);
      toast.success('Expense deleted and balances recalculated.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const confirmMutation = useMutation({
    mutationFn: (settlementId: number) =>
      settlementService.confirmSettlement(tripId, settlementId),
    onSuccess: () => {
      invalidateAll();
      setConfirmTarget(null);
      toast.success('Payment confirmed! Balances updated.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const disputeMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      settlementService.disputeSettlement(tripId, id, reason),
    onSuccess: () => {
      invalidateAll();
      setDisputeTarget(null);
      setDisputeReason('');
      toast.success('Payment marked as disputed. Payer has been notified.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const cancelMutation = useMutation({
    mutationFn: (settlementId: number) =>
      settlementService.cancelSettlement(tripId, settlementId),
    onSuccess: () => {
      invalidateAll();
      setCancelTarget(null);
      toast.success('Pending settlement cancelled.');
    },
    onError: (err) => toast.error(extractErrorMessage(err)),
  });

  const summary = summaryQuery.data;
  const expenses = expensesQuery.data || [];
  const settlements = settlementsQuery.data || [];
  const myBalance = summary?.members.find((m) => m.userId === currentUserId);
  const transfers = summary?.suggestedTransfers || [];

  const youOwe = transfers.filter((t) => t.fromUserId === currentUserId);
  const owesYou = transfers.filter((t) => t.toUserId === currentUserId);
  const otherTransfers = transfers.filter(
    (t) => t.fromUserId !== currentUserId && t.toUserId !== currentUserId
  );

  const awaitingConfirmationCount = settlements.filter(
    (s) => s.status === 'AWAITING_CONFIRMATION'
  ).length;
  const settledHistory = settlements.filter((s) => s.status === 'SETTLED');

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-navy-500">Total Trip Spend</p>
          <p className="text-2xl font-extrabold text-navy-900 mt-1">
            {formatCurrency(summary?.totalTripSpend ?? 0)}
          </p>
          <p className="text-[11px] text-navy-400 mt-1">
            {expenses.length} recorded {expenses.length === 1 ? 'expense' : 'expenses'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-navy-500">Your Net Balance</p>
          <p
            className={`text-2xl font-extrabold mt-1 ${
              (myBalance?.netBalance ?? 0) > 0.009
                ? 'text-emerald-700'
                : (myBalance?.netBalance ?? 0) < -0.009
                ? 'text-rose-600'
                : 'text-navy-900'
            }`}
          >
            {formatCurrency(myBalance?.netBalance ?? 0)}
          </p>
          <p className="text-[11px] text-navy-400 mt-1">
            {(myBalance?.netBalance ?? 0) > 0.009
              ? 'You are owed money overall'
              : (myBalance?.netBalance ?? 0) < -0.009
              ? 'You owe money overall'
              : 'You are all settled up'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-navy-500">Pending Confirmations</p>
          <p className="text-2xl font-extrabold text-coral-600 mt-1">
            {awaitingConfirmationCount}
          </p>
          <p className="text-[11px] text-navy-400 mt-1">
            {settledHistory.length} confirmed {settledHistory.length === 1 ? 'settlement' : 'settlements'}
          </p>
        </Card>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-navy-900">Balances &amp; Settlements</h2>
          <p className="text-xs text-navy-500">
            Debt-simplified suggestions. Only receiver-confirmed payments update balances.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Button
              size="sm"
              leftIcon={<Receipt className="w-4 h-4" />}
              onClick={onOpenAddExpense}
            >
              Add expense
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            leftIcon={<ArrowRightLeft className="w-4 h-4" />}
            onClick={() => setSettlementModalState({ open: true, mode: 'payer' })}
          >
            Mark as paid
          </Button>
        </div>
      </div>

      {/* You owe / Owes you clear sections */}
      {summaryQuery.isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="h-40 rounded-2xl bg-sand-100 animate-pulse" />
          <div className="h-40 rounded-2xl bg-sand-100 animate-pulse" />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {/* You owe */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-navy-900">You owe</h3>
                <p className="text-[11px] text-navy-500">Payments you need to send</p>
              </div>
            </div>

            {youOwe.length === 0 ? (
              <p className="text-sm text-emerald-700 font-semibold py-4 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                You don&apos;t owe anyone right now.
              </p>
            ) : (
              <div className="space-y-3">
                {youOwe.map((t) => (
                  <div
                    key={`${t.fromUserId}-${t.toUserId}`}
                    className="rounded-xl border border-rose-100 bg-rose-50/40 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={t.toUserName} src={t.toAvatarUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-navy-900 truncate">
                            You owe {t.toUserName}
                          </p>
                          <p className="text-[11px] text-navy-500">
                            {t.toUpiId ? `UPI: ${t.toUpiId}` : 'No UPI ID saved yet'}
                          </p>
                        </div>
                      </div>
                      <span className="text-base font-extrabold text-rose-600 shrink-0">
                        {formatCurrency(t.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<Smartphone className="w-3.5 h-3.5" />}
                        onClick={() => setUpiTarget(t)}
                      >
                        Pay via UPI
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setSettlementModalState({
                            open: true,
                            mode: 'payer',
                            counterpartyId: t.toUserId,
                            amount: t.amount,
                          })
                        }
                      >
                        Mark as paid
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Owes you */}
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-navy-900">Owes you</h3>
                <p className="text-[11px] text-navy-500">Payments owed to you</p>
              </div>
            </div>

            {owesYou.length === 0 ? (
              <p className="text-sm text-navy-500 py-4">No one owes you money right now.</p>
            ) : (
              <div className="space-y-3">
                {owesYou.map((t) => (
                  <div
                    key={`${t.fromUserId}-${t.toUserId}`}
                    className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={t.fromUserName} src={t.fromAvatarUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-navy-900 truncate">
                            {t.fromUserName} owes you
                          </p>
                          <p className="text-[11px] text-navy-500">Suggested simplified amount</p>
                        </div>
                      </div>
                      <span className="text-base font-extrabold text-emerald-700 shrink-0">
                        {formatCurrency(t.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                        onClick={() =>
                          setSettlementModalState({
                            open: true,
                            mode: 'receiver',
                            counterpartyId: t.fromUserId,
                            amount: t.amount,
                          })
                        }
                      >
                        Confirm cash received
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Group Other Suggested Transfers */}
      {otherTransfers.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-extrabold text-navy-900 mb-3">
            Other Group Transfers (Simplified)
          </h3>
          <div className="divide-y divide-navy-100">
            {otherTransfers.map((t) => (
              <div
                key={`${t.fromUserId}-${t.toUserId}`}
                className="py-2.5 flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar name={t.fromUserName} src={t.fromAvatarUrl} size="xs" />
                  <span className="font-semibold text-navy-900 truncate">{t.fromUserName}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-navy-400 shrink-0" />
                  <Avatar name={t.toUserName} src={t.toAvatarUrl} size="xs" />
                  <span className="font-semibold text-navy-900 truncate">{t.toUserName}</span>
                </div>
                <span className="font-bold text-navy-900 shrink-0">{formatCurrency(t.amount)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Settlement History & Confirmation Workflow */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-extrabold text-navy-900">Settlement History</h3>
            <p className="text-xs text-navy-500">
              Full audit trail of initiated, confirmed, disputed, and cancelled payments.
            </p>
          </div>
        </div>

        {settlementsQuery.isLoading ? (
          <div className="h-24 bg-sand-100 rounded-xl animate-pulse" />
        ) : settlements.length === 0 ? (
          <EmptyState
            icon={ArrowRightLeft}
            title="No settlements recorded yet"
            description="When someone pays a balance via UPI, cash, or bank transfer, it appears here for confirmation."
          />
        ) : (
          <div className="space-y-3">
            {settlements.map((s) => {
              const isPayee = s.payeeId === currentUserId;
              const isPayer = s.payerId === currentUserId;
              const isExpanded = expandedHistoryId === s.id;

              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-navy-100 bg-white overflow-hidden"
                >
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                          s.status === 'SETTLED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.status === 'DISPUTED'
                            ? 'bg-rose-50 text-rose-600'
                            : s.status === 'AWAITING_CONFIRMATION'
                            ? 'bg-coral-50 text-coral-600'
                            : 'bg-sand-100 text-navy-500'
                        }`}
                      >
                        {s.status === 'SETTLED' ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : s.status === 'DISPUTED' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : s.status === 'CANCELLED' ? (
                          <XCircle className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-navy-900">
                          {s.payerName} paid {s.payeeName}{' '}
                          <span className="text-teal-700">{formatCurrency(s.amount)}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <Badge variant={statusBadgeVariant(s.status)} size="sm">
                            {statusLabel(s.status)}
                          </Badge>
                          <Badge variant="navy" size="sm">
                            {s.paymentMethod.replace('_', ' ')}
                          </Badge>
                          <span className="text-[11px] text-navy-400">
                            {formatDate(s.createdAt, 'MMM d, yyyy h:mm a')}
                          </span>
                        </div>
                        {s.note && (
                          <p className="text-xs text-navy-600 mt-1.5">Note: {s.note}</p>
                        )}
                        {s.disputeReason && s.status === 'DISPUTED' && (
                          <p className="text-xs text-rose-600 font-medium mt-1">
                            Dispute reason: {s.disputeReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isPayee && s.status === 'AWAITING_CONFIRMATION' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            onClick={() => setConfirmTarget(s)}
                          >
                            Confirm received
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setDisputeTarget(s);
                              setDisputeReason('');
                            }}
                          >
                            Dispute
                          </Button>
                        </>
                      )}
                      {isPayee && s.status === 'DISPUTED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmTarget(s)}
                        >
                          Mark received
                        </Button>
                      )}
                      {isPayer &&
                        (s.status === 'AWAITING_CONFIRMATION' || s.status === 'PENDING') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCancelTarget(s)}
                          >
                            Cancel
                          </Button>
                        )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setExpandedHistoryId(isExpanded ? null : s.id)}
                        title="Toggle audit trail"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {isExpanded && s.events?.length > 0 && (
                    <div className="border-t border-navy-100 bg-sand-50 px-4 py-3 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-navy-500">
                        Audit Trail
                      </p>
                      {s.events.map((ev) => (
                        <div key={ev.id} className="text-xs text-navy-600 flex flex-wrap gap-1.5">
                          <span className="font-semibold text-navy-900">{ev.actorName}</span>
                          <span>· {ev.action.replace(/_/g, ' ').toLowerCase()}</span>
                          <span className="text-navy-400">
                            ({formatDate(ev.createdAt, 'MMM d, h:mm a')})
                          </span>
                          {ev.note && <span className="italic text-navy-500">— {ev.note}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Recorded Expenses List */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-extrabold text-navy-900">Expenses</h3>
            <p className="text-xs text-navy-500">All shared expenses recorded for this trip</p>
          </div>
        </div>

        {expensesQuery.isLoading ? (
          <div className="h-24 bg-sand-100 rounded-xl animate-pulse" />
        ) : expenses.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No expenses yet"
            description="Record your first shared expense to start calculating group balances."
            action={canEdit ? <Button onClick={onOpenAddExpense}>Add expense</Button> : undefined}
          />
        ) : (
          <div className="divide-y divide-navy-100">
            {expenses.map((exp) => {
              const canDelete = isOwner || exp.paidById === currentUserId;
              return (
                <div
                  key={exp.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Avatar name={exp.paidByName} src={exp.paidByAvatarUrl} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-navy-900">{exp.title}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <Badge variant="navy" size="sm">
                          {exp.category}
                        </Badge>
                        <span className="text-xs text-navy-500">
                          Paid by <strong className="text-navy-700">{exp.paidByName}</strong> ·{' '}
                          {formatDate(exp.expenseDate)}
                        </span>
                      </div>
                      {exp.splits?.length > 0 && (
                        <p className="text-[11px] text-navy-400 mt-1">
                          Split:{' '}
                          {exp.splits
                            .filter((sp) => sp.shareAmount > 0)
                            .map((sp) => `${sp.userName} (${formatCurrency(sp.shareAmount)})`)
                            .join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <span className="text-base font-extrabold text-navy-900">
                      {formatCurrency(exp.amount)}
                    </span>
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Delete expense"
                        onClick={() => setDeleteExpenseId(exp.id)}
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modals & Confirmation Dialogs */}
      {upiTarget && (
        <UpiPayModal
          isOpen={Boolean(upiTarget)}
          onClose={() => setUpiTarget(null)}
          receiverName={upiTarget.toUserName}
          receiverAvatarUrl={upiTarget.toAvatarUrl}
          receiverUpiId={upiTarget.toUpiId}
          amount={upiTarget.amount}
          tripTitle={tripTitle}
          onMarkAsPaid={() =>
            setSettlementModalState({
              open: true,
              mode: 'payer',
              counterpartyId: upiTarget.toUserId,
              amount: upiTarget.amount,
            })
          }
        />
      )}

      <AddSettlementModal
        isOpen={settlementModalState.open}
        onClose={() => setSettlementModalState({ open: false, mode: 'payer' })}
        tripId={tripId}
        members={members}
        currentUserId={currentUserId}
        mode={settlementModalState.mode}
        defaultCounterpartyId={settlementModalState.counterpartyId}
        defaultAmount={settlementModalState.amount}
      />

      <ConfirmDialog
        isOpen={deleteExpenseId !== null}
        onClose={() => setDeleteExpenseId(null)}
        onConfirm={() => deleteExpenseId !== null && deleteExpenseMutation.mutate(deleteExpenseId)}
        title="Delete expense"
        message="Deleting this expense will immediately recalculate all member balances for this trip."
        confirmText="Delete expense"
        variant="danger"
        isLoading={deleteExpenseMutation.isPending}
      />

      <ConfirmDialog
        isOpen={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        onConfirm={() => confirmTarget && confirmMutation.mutate(confirmTarget.id)}
        title="Confirm payment received"
        message={
          confirmTarget
            ? `Confirm that you actually received ${formatCurrency(confirmTarget.amount)} from ${confirmTarget.payerName}? This marks the settlement as SETTLED and updates trip balances.`
            : ''
        }
        confirmText="Confirm received"
        variant="primary"
        isLoading={confirmMutation.isPending}
      />

      <ConfirmDialog
        isOpen={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
        title="Cancel pending settlement"
        message="Are you sure you want to cancel this unconfirmed payment record?"
        confirmText="Cancel payment"
        variant="danger"
        isLoading={cancelMutation.isPending}
      />

      <Modal
        isOpen={disputeTarget !== null}
        onClose={() => {
          setDisputeTarget(null);
          setDisputeReason('');
        }}
        title="Dispute Payment"
        description={
          disputeTarget
            ? `Let ${disputeTarget.payerName} know you have not received ${formatCurrency(disputeTarget.amount)}.`
            : ''
        }
        maxWidth="sm"
      >
        <div className="space-y-4">
          <Textarea
            label="Reason (optional)"
            placeholder="e.g., Amount not credited to my bank account yet"
            rows={3}
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDisputeTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={disputeMutation.isPending}
              onClick={() =>
                disputeTarget &&
                disputeMutation.mutate({ id: disputeTarget.id, reason: disputeReason })
              }
            >
              Mark as Disputed
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
