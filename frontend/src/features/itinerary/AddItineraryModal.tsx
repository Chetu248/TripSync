import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { itineraryService } from '@/services/itinerary.service';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const createItinerarySchema = z.object({
  date: z.string().min(1, 'Date is required'),
  note: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional(),
});

type CreateItineraryFormValues = z.infer<typeof createItinerarySchema>;

export interface AddItineraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: number;
  defaultDate?: string;
}

export const AddItineraryModal = ({
  isOpen,
  onClose,
  tripId,
  defaultDate,
}: AddItineraryModalProps) => {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateItineraryFormValues>({
    resolver: zodResolver(createItinerarySchema),
    defaultValues: {
      date: defaultDate || new Date().toISOString().split('T')[0],
      note: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateItineraryFormValues) =>
      itineraryService.createItinerary(tripId, {
        date: values.date,
        note: values.note?.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', tripId] });
      toast.success('Itinerary day added!');
      reset();
      onClose();
    },
  });

  const onSubmit = (values: CreateItineraryFormValues) => {
    createMutation.mutate(values);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset();
        createMutation.reset();
        onClose();
      }}
      title="Add Day to Itinerary"
      description="Schedule activities and notes for a specific day."
      maxWidth="sm"
    >
      {createMutation.isError && (
        <ErrorAlert
          message={extractErrorMessage(createMutation.error)}
          onDismiss={() => createMutation.reset()}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Itinerary Date"
          type="date"
          error={errors.date?.message}
          required
          {...register('date')}
        />

        <Textarea
          label="Day Notes / Theme"
          placeholder="e.g., Coastal drive & scenic viewpoints..."
          rows={3}
          error={errors.note?.message}
          {...register('note')}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={createMutation.isPending}>
            Add Day
          </Button>
        </div>
      </form>
    </Modal>
  );
};
