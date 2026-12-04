import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { settlementService } from '@/services/settlement.service';
import { TripMemberResponse } from '@/types/trip.types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const settlementSchema = z.object({
  payeeId: z.string().min(1, 'Select a recipient'),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0.01, 'Amount must be at least 0.01'),
  note: z.string().max(500, 'Note cannot exceed 500 characters').optional(),
});

type SettlementFormValues = z.infer<typeof settlementSchema>;

export interface AddSettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: number;
  members: TripMemberResponse[];
  currentUserId?: number;
}

export const AddSettlementModal = ({
  isOpen,
  onClose,
  tripId,
  members,
  currentUserId,
}: AddSettlementModalProps) => {
  const queryClient = useQueryClient();
  const eligibleMembers = members.filter((m) => m.userId !== currentUserId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettlementFormValues>({
    resolver: zodResolver(settlementSchema),
    defaultValues: {
      payeeId: eligibleMembers[0] ? String(eligibleMembers[0].userId) : '',
      amount: '',
      note: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: SettlementFormValues) =>
      settlementService.createSettlement(tripId, {
        payeeId: Number(values.payeeId),
        amount: Number(values.amount),
        note: values.note?.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances', tripId] });
      toast.success('Settlement recorded!');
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
      title="Record Settlement"
      description="Log a payment made to another trip member to settle balances."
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
            label="Paid To"
            options={eligibleMembers.map((m) => ({
              value: String(m.userId),
              label: `${m.fullName} (${m.email})`,
            }))}
            error={errors.payeeId?.message}
            required
            {...register('payeeId')}
          />

          <Input
            label="Amount (USD)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            error={errors.amount?.message}
            required
            {...register('amount')}
          />

          <Textarea
            label="Note"
            placeholder="e.g., Paid via bank transfer"
            rows={2}
            error={errors.note?.message}
            {...register('note')}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={mutation.isPending}>
              Record Payment
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
