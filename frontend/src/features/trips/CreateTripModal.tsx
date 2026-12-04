import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tripService } from '@/services/trip.service';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { extractErrorMessage } from '@/lib/api-client';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const createTripSchema = z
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

type CreateTripFormValues = z.infer<typeof createTripSchema>;

export interface CreateTripModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateTripModal = ({ isOpen, onClose }: CreateTripModalProps) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTripFormValues>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      title: '',
      destination: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    },
  });

  const createMutation = useMutation({
    mutationFn: tripService.createTrip,
    onSuccess: (newTrip) => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      toast.success('Trip created successfully!');
      reset();
      onClose();
      navigate(`/trips/${newTrip.id}`);
    },
  });

  const onSubmit = (values: CreateTripFormValues) => {
    createMutation.mutate({
      title: values.title.trim(),
      destination: values.destination.trim(),
      description: values.description?.trim() || '',
      startDate: values.startDate,
      endDate: values.endDate,
    });
  };

  const handleClose = () => {
    reset();
    createMutation.reset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Trip"
      description="Start planning your next getaway with your travel group."
      maxWidth="md"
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
          placeholder="Add trip highlights, packing ideas, or general overview..."
          rows={3}
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-navy-100">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={createMutation.isPending}>
            Create Trip
          </Button>
        </div>
      </form>
    </Modal>
  );
};
