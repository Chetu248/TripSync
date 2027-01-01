import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { expenseService } from '@/services/expense.service';
import { ExpenseCategory } from '@/types/expense.types';
import { TripMemberResponse } from '@/types/trip.types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'ACCOMMODATION', label: 'Accommodation' },
  { value: 'TRANSPORT', label: 'Transport' },
  { value: 'FOOD', label: 'Food & Dining' },
  { value: 'ACTIVITIES', label: 'Activities' },
  { value: 'SHOPPING', label: 'Shopping' },
  { value: 'OTHER', label: 'Other' },
];

const expenseSchema = z.object({
  title: z.string().min(1, 'Title is required').max(150, 'Title cannot exceed 150 characters'),
  description: z.string().max(1000, 'Description cannot exceed 1000 characters').optional(),
  category: z.enum(['ACCOMMODATION', 'TRANSPORT', 'FOOD', 'ACTIVITIES', 'SHOPPING', 'OTHER']),
  amount: z
    .string()
    .min(1, 'Amount is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 0.01, 'Amount must be at least 0.01'),
  expenseDate: z.string().min(1, 'Date is required'),
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

export interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: number;
  members: TripMemberResponse[];
}

export const AddExpenseModal = ({
  isOpen,
  onClose,
  tripId,
  members,
}: AddExpenseModalProps) => {
  const queryClient = useQueryClient();
  const [splits, setSplits] = useState<Record<number, string>>({});
  const [splitError, setSplitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'FOOD',
      amount: '',
      expenseDate: new Date().toISOString().slice(0, 10),
    },
  });

  const amountValue = watch('amount');

  const splitEqually = (totalStr: string) => {
    const total = Number(totalStr);
    if (!members.length || Number.isNaN(total) || total <= 0) return;
    const totalCents = Math.round(total * 100);
    const baseCents = Math.floor(totalCents / members.length);
    const remainder = totalCents - baseCents * members.length;

    const next: Record<number, string> = {};
    members.forEach((m, index) => {
      const cents = baseCents + (index < remainder ? 1 : 0);
      next[m.userId] = (cents / 100).toFixed(2);
    });
    setSplits(next);
    setSplitError(null);
  };

  useEffect(() => {
    if (isOpen) {
      setSplitError(null);
      const initial: Record<number, string> = {};
      members.forEach((m) => {
        initial[m.userId] = '0.00';
      });
      setSplits(initial);
    }
  }, [isOpen, members]);

  const mutation = useMutation({
    mutationFn: (values: ExpenseFormValues) => {
      const parsedSplits = members.map((m) => ({
        userId: m.userId,
        shareAmount: Number(splits[m.userId] || 0),
      }));

      return expenseService.createExpense(tripId, {
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        category: values.category,
        amount: Number(values.amount),
        expenseDate: values.expenseDate,
        splits: parsedSplits,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['balances', tripId] });
      queryClient.invalidateQueries({ queryKey: ['balance-summary', tripId] });
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Expense recorded!');
      reset();
      onClose();
    },
  });

  const onSubmit = (values: ExpenseFormValues) => {
    const totalAmount = Number(values.amount);
    const splitSum = members.reduce((sum, m) => sum + Number(splits[m.userId] || 0), 0);
    if (Math.abs(splitSum - totalAmount) > 0.01) {
      setSplitError(
        `Split shares (${splitSum.toFixed(2)}) must equal the total amount (${totalAmount.toFixed(2)}).`
      );
      return;
    }
    setSplitError(null);
    mutation.mutate(values);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset();
        mutation.reset();
        setSplitError(null);
        onClose();
      }}
      title="Add Trip Expense"
      description="Record a shared expense and split it among trip members."
      maxWidth="md"
    >
      {mutation.isError && (
        <ErrorAlert
          message={extractErrorMessage(mutation.error)}
          onDismiss={() => mutation.reset()}
          className="mb-4"
        />
      )}

      {splitError && (
        <ErrorAlert message={splitError} onDismiss={() => setSplitError(null)} className="mb-4" />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Expense Title"
          placeholder="e.g., Shinkansen Tickets"
          error={errors.title?.message}
          required
          {...register('title')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Category"
            options={CATEGORIES}
            error={errors.category?.message}
            required
            {...register('category')}
          />
          <Input
            label="Expense Date"
            type="date"
            error={errors.expenseDate?.message}
            required
            {...register('expenseDate')}
          />
        </div>

        <Input
          label="Total Amount (INR ₹)"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          error={errors.amount?.message}
          required
          {...register('amount')}
        />

        <Textarea
          label="Description"
          placeholder="Optional details about this expense..."
          rows={2}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="pt-2 border-t border-navy-100">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-bold text-navy-900">Split Breakdown</p>
              <p className="text-xs text-navy-500">Enter each member&apos;s share</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => splitEqually(amountValue)}
              disabled={!amountValue || Number(amountValue) <= 0 || members.length === 0}
            >
              Split Equally
            </Button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {members.map((member) => (
              <div
                key={member.userId}
                className="flex items-center justify-between gap-3 rounded-lg bg-sand-50 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-900 truncate">{member.fullName}</p>
                  <p className="text-xs text-navy-500 truncate">{member.email}</p>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  aria-label={`Share for ${member.fullName}`}
                  value={splits[member.userId] ?? '0.00'}
                  onChange={(e) => {
                    setSplits((prev) => ({ ...prev, [member.userId]: e.target.value }));
                    setSplitError(null);
                  }}
                  className="w-28 px-2.5 py-1.5 text-sm text-right rounded-lg border border-navy-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={mutation.isPending}>
            Save Expense
          </Button>
        </div>
      </form>
    </Modal>
  );
};
