import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { itineraryService } from '@/services/itinerary.service';
import { ActivityResponse } from '@/types/itinerary.types';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { toast } from 'sonner';

const activitySchema = z
  .object({
    title: z.string().min(1, 'Title is required').max(150, 'Title cannot exceed 150 characters'),
    location: z.string().max(255, 'Location cannot exceed 255 characters').optional(),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    estimatedCost: z
      .string()
      .optional()
      .refine((v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= 0), 'Enter a valid cost'),
    description: z.string().max(1000, 'Description cannot exceed 1000 characters').optional(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

type ActivityFormValues = z.infer<typeof activitySchema>;

export interface AddActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: number;
  itineraryId: number;
  activity?: ActivityResponse | null;
}

const normalizeTimeInput = (time?: string) => (time ? time.slice(0, 5) : '09:00');

export const AddActivityModal = ({
  isOpen,
  onClose,
  tripId,
  itineraryId,
  activity,
}: AddActivityModalProps) => {
  const queryClient = useQueryClient();
  const isEditing = Boolean(activity);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      title: '',
      location: '',
      startTime: '09:00',
      endTime: '11:00',
      estimatedCost: '',
      description: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        title: activity?.title || '',
        location: activity?.location || '',
        startTime: normalizeTimeInput(activity?.startTime) || '09:00',
        endTime: normalizeTimeInput(activity?.endTime) || '11:00',
        estimatedCost:
          activity?.estimatedCost !== undefined && activity?.estimatedCost !== null
            ? String(activity.estimatedCost)
            : '',
        description: activity?.description || '',
      });
    }
  }, [isOpen, activity, reset]);

  const mutation = useMutation({
    mutationFn: (values: ActivityFormValues) => {
      const payload = {
        title: values.title.trim(),
        location: values.location?.trim() || undefined,
        startTime: values.startTime.length === 5 ? `${values.startTime}:00` : values.startTime,
        endTime: values.endTime.length === 5 ? `${values.endTime}:00` : values.endTime,
        estimatedCost: values.estimatedCost ? Number(values.estimatedCost) : undefined,
        description: values.description?.trim() || undefined,
        displayOrder: activity?.displayOrder,
      };
      return isEditing && activity
        ? itineraryService.updateActivity(tripId, itineraryId, activity.id, payload)
        : itineraryService.createActivity(tripId, itineraryId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', tripId] });
      toast.success(isEditing ? 'Activity updated!' : 'Activity added!');
      onClose();
    },
  });

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        mutation.reset();
        onClose();
      }}
      title={isEditing ? 'Edit Activity' : 'Add Activity'}
      description="Schedule an activity with time, location, and optional cost."
      maxWidth="md"
    >
      {mutation.isError && (
        <ErrorAlert
          message={extractErrorMessage(mutation.error)}
          onDismiss={() => mutation.reset()}
          className="mb-4"
        />
      )}

      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-4">
        <Input
          label="Activity Title"
          placeholder="e.g., Visit Fushimi Inari Shrine"
          error={errors.title?.message}
          required
          {...register('title')}
        />

        <Input
          label="Location"
          placeholder="e.g., Kyoto, Japan"
          error={errors.location?.message}
          {...register('location')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Start Time"
            type="time"
            error={errors.startTime?.message}
            required
            {...register('startTime')}
          />
          <Input
            label="End Time"
            type="time"
            error={errors.endTime?.message}
            required
            {...register('endTime')}
          />
        </div>

        <Input
          label="Estimated Cost (USD)"
          type="number"
          step="0.01"
          min="0"
          placeholder="0.00"
          error={errors.estimatedCost?.message}
          {...register('estimatedCost')}
        />

        <Textarea
          label="Description"
          placeholder="Notes, booking references, or meeting point..."
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={mutation.isPending}>
            {isEditing ? 'Save Changes' : 'Add Activity'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
