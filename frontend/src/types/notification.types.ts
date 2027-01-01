export type NotificationType =
  | 'INVITATION_RECEIVED'
  | 'INVITATION_ACCEPTED'
  | 'INVITATION_REJECTED'
  | 'EXPENSE_ADDED'
  | 'EXPENSE_UPDATED'
  | 'SETTLEMENT_REQUESTED'
  | 'SETTLEMENT_CONFIRMED'
  | 'SETTLEMENT_DISPUTED'
  | 'SETTLEMENT_CANCELLED'
  | 'PAYMENT_REMINDER';

export interface NotificationResponse {
  id: number;
  tripId: number;
  tripTitle?: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  targetTab?: string | null;
  createdAt: string;
}
