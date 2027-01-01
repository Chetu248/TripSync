import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { settlementService } from '@/services/settlement.service';
import { PaymentMethod } from '@/types/settlement.types';
import { TripMemberResponse } from '@/types/trip.types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'OTHER', label: 'Other' },
];

const settlementSchema = z.object({
  counterpartyId: z.string().min(1, 'Select a trip member'),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0.01, 'Amount must be at least 0.01'),
  paymentMethod: z.enum(['UPI', 'CASH', 'BANK_TRANSFER', 'OTHER']),
  note: z.string().max(500, 'Note cannot exceed 500 characters').optional(),
});

type SettlementFormValues = z.infer<typeof settlementSchema>;

export interface AddSettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: number;
  members: TripMemberResponse[];
  currentUserId?: number;
  mode?: 'payer' | 'receiver';
  defaultCounterpartyId?: number;
  defaultAmount?: number;
  defaultMethod?: PaymentMethod;
}

export const AddSettlementModal = ({
  isOpen,
  onClose,
  tripId,
  members,
  currentUserId,
  mode = 'payer',
  defaultCounterpartyId,
  defaultAmount,
  defaultMethod = 'UPI',
}: AddSettlementModalProps) => {
  const queryClient = useQueryClient();
  const eligibleMembers = members.filter((m) => m.userId !== currentUserId);
  const isReceiverMode = mode === 'receiver';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettlementFormValues>({
    resolver: zodResolver(settlementSchema),
    defaultValues: {
      counterpartyId: defaultCounterpartyId
        ? String(defaultCounterpartyId)
        : eligibleMembers[0]
        ? String(eligibleMembers[0].userId)
        : '',
      amount: defaultAmount ? defaultAmount.toFixed(2) : '',
      paymentMethod: defaultMethod,
      note: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        counterpartyId: defaultCounterpartyId
          ? String(defaultCounterpartyId)
          : eligibleMembers[0]
          ? String(eligibleMembers[0].userId)
          : '',
        amount: defaultAmount ? defaultAmount.toFixed(2) : '',
        paymentMethod: isReceiverMode ? 'CASH' : defaultMethod,
        note: '',
      });
    }
  }, [isOpen, defaultCounterpartyId, defaultAmount, defaultMethod, isReceiverMode, eligibleMembers.length, reset]);

  const mutation = useMutation({
    mutationFn: (values: SettlementFormValues) => {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${tripId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      return settlementService.createSettlement(tripId, {
        payerId: isReceiverMode ? Number(values.counterpartyId) : undefined,
        payeeId: isReceiverMode ? undefined : Number(values.counterpartyId),
        amount: Number(values.amount),
        paymentMethod: values.paymentMethod,
        note: values.note?.trim() || undefined,
        recordedByReceiver: isReceiverMode,
        idempotencyKey,
      });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['balances', tripId] });
      queryClient.invalidateQueries({ queryKey: ['balance-summary', tripId] });
      queryClient.invalidateQueries({ queryKey: ['settlements', tripId] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (created.status === 'SETTLED') {
        toast.success('Payment confirmed received and balances updated.');
      } else {
        toast.success('Payment recorded — awaiting receiver confirmation.');
      }
      reset();
      onClose();
    },
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset();
        mutation.reset();
        onClose();
      }}
      title={isReceiverMode ? 'Confirm Payment Received' : 'Mark Payment as Sent'}
      description={
        isReceiverMode
          ? 'Record cash or transfer you have already received. This updates balances immediately.'
          : 'This notifies the receiver to confirm receipt. Balances update only after they confirm.'
      }
      maxWidth="sm"
    >
      {mutation.isError && (
        <ErrorAlert
          message={extractErrorMessage(mutation.error)}
          onDismiss={() => mutation.reset()}
          className="mb-4"
        />
      )}

      {eligibleMembers.length === 0 ? (
        <p className="text-sm text-navy-600 py-4">
          Add at least one other member to the trip before recording a settlement.
        </p>
      ) : (
        <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
          <Select
            label={isReceiverMode ? 'Received From' : 'Paid To'}
            options={eligibleMembers.map((m) => ({
              value: String(m.userId),
              label: `${m.fullName} (${m.email})`,
            }))}
            error={errors.counterpartyId?.message}
            required
            {...register('counterpartyId')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Amount (INR ₹)"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              error={errors.amount?.message}
              required
              {...register('amount')}
            />

            <Select
              label="Method"
              options={METHODS}
              error={errors.paymentMethod?.message}
              required
              {...register('paymentMethod')}
            />
          </div>

          <Textarea
            label="Note (optional)"
            placeholder={
              isReceiverMode
                ? 'e.g., Received cash at dinner'
                : 'e.g., Paid via GPay / UTR reference'
            }
            rows={2}
            error={errors.note?.message}
            {...register('note')}
          />

          {!isReceiverMode && (
            <p className="text-xs text-coral-800 bg-coral-50 border border-coral-200 rounded-xl px-3 py-2">
              Status will be set to <strong>Awaiting receiver confirmation</strong> until they
              confirm receipt.
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={mutation.isPending}>
              {isReceiverMode ? 'Confirm Received' : 'Submit for Confirmation'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
