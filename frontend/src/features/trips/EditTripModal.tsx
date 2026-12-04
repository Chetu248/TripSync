import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tripService } from '@/services/trip.service';
import { TripResponse } from '@/types/trip.types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const updateTripSchema = z
  .object({
    title: z.string().min(1, 'Trip title is required').max(150, 'Title cannot exceed 150 characters'),
    destination: z
      .string()
      .min(1, 'Destination is required')
      .max(200, 'Destination cannot exceed 200 characters'),
    description: z.string().max(1000, 'Description cannot exceed 1000 characters').optional(),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'End date cannot be before start date',
    path: ['endDate'],
  });

type UpdateTripFormValues = z.infer<typeof updateTripSchema>;

export interface EditTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripResponse;
}

export const EditTripModal = ({ isOpen, onClose, trip }: EditTripModalProps) => {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateTripFormValues>({
    resolver: zodResolver(updateTripSchema),
    defaultValues: {
      title: trip.title,
      destination: trip.destination,
      description: trip.description || '',
      startDate: trip.startDate,
      endDate: trip.endDate,
    },
  });

  useEffect(() => {
    reset({
      title: trip.title,
      destination: trip.destination,
      description: trip.description || '',
      startDate: trip.startDate,
      endDate: trip.endDate,
    });
  }, [trip, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: UpdateTripFormValues) =>
      tripService.updateTrip(trip.id, {
        title: values.title.trim(),
        destination: values.destination.trim(),
        description: values.description?.trim() || '',
        startDate: values.startDate,
        endDate: values.endDate,
      }),
    onSuccess: (updatedTrip) => {
      queryClient.setQueryData(['trip', trip.id], updatedTrip);
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      toast.success('Trip updated successfully!');
      onClose();
    },
  });

  const onSubmit = (values: UpdateTripFormValues) => {
    updateMutation.mutate(values);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Trip Details"
      description="Update trip information, destinations, or dates."
      maxWidth="md"
    >
      {updateMutation.isError && (
        <ErrorAlert
          message={extractErrorMessage(updateMutation.error)}
          onDismiss={() => updateMutation.reset()}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Trip Title"
          placeholder="e.g., Summer in Amalfi Coast"
          error={errors.title?.message}
          required
          {...register('title')}
        />

        <Input
          label="Destination"
          placeholder="e.g., Positano, Italy"
          error={errors.destination?.message}
          required
          {...register('destination')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Start Date"
            type="date"
            error={errors.startDate?.message}
            required
            {...register('startDate')}
          />
          <Input
            label="End Date"
            type="date"
            error={errors.endDate?.message}
            required
            {...register('endDate')}
          />
        </div>

        <Textarea
          label="Description & Notes"
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};
