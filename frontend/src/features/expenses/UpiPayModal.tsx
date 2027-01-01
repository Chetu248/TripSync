import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { buildUpiLink, formatCurrency } from '@/lib/formatters';
import { Check, Copy, ExternalLink, Info, Smartphone } from 'lucide-react';
import { toast } from 'sonner';

interface UpiPayModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiverName: string;
  receiverAvatarUrl?: string | null;
  receiverUpiId?: string | null;
  amount: number;
  tripTitle: string;
  onMarkAsPaid: () => void;
}

export const UpiPayModal = ({
  isOpen,
  onClose,
  receiverName,
  receiverAvatarUrl,
  receiverUpiId,
  amount,
  tripTitle,
  onMarkAsPaid,
}: UpiPayModalProps) => {
  const [copiedField, setCopiedField] = useState<'upi' | 'amount' | null>(null);

  const hasUpi = Boolean(receiverUpiId && receiverUpiId.trim());
  const note = `TripSync: ${tripTitle}`;
  const upiLink = hasUpi
    ? buildUpiLink({
        upiId: receiverUpiId!,
        name: receiverName,
        amount,
        note,
      })
    : '';

  const copyText = async (text: string, field: 'upi' | 'amount') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(field === 'upi' ? 'UPI ID copied!' : 'Amount copied!');
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error('Could not copy to clipboard.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pay via UPI"
      description={`Settle your balance with ${receiverName}.`}
      maxWidth="sm"
    >
      <div className="space-y-5">
        <div className="flex items-center gap-3 p-4 rounded-xl bg-sand-50 border border-navy-100">
          <Avatar name={receiverName} src={receiverAvatarUrl} size="lg" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-navy-500">Paying to</p>
            <p className="text-base font-extrabold text-navy-900 truncate">{receiverName}</p>
            <p className="text-lg font-extrabold text-teal-700 mt-0.5">{formatCurrency(amount)}</p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => copyText(amount.toFixed(2), 'amount')}
            title="Copy exact amount"
          >
            {copiedField === 'amount' ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        </div>

        {hasUpi ? (
          <>
            <div className="rounded-xl border border-navy-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-500">
                    Receiver UPI ID
                  </p>
                  <p className="text-sm font-bold text-navy-900 break-all mt-0.5">
                    {receiverUpiId}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={
                    copiedField === 'upi' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={() => copyText(receiverUpiId!, 'upi')}
                >
                  {copiedField === 'upi' ? 'Copied' : 'Copy'}
                </Button>
              </div>

              <a
                href={upiLink}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm px-4 py-2.5 transition-colors shadow-sm"
              >
                <Smartphone className="w-4 h-4" />
                <span>Open UPI App</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>

              <p className="text-[11px] text-navy-500 leading-relaxed">
                On desktop or if no UPI app opens automatically, copy the UPI ID and amount above
                to pay from GPay, PhonePe, Paytm, or your bank app.
              </p>
            </div>
          </>
        ) : (
          <div className="rounded-xl bg-coral-50 border border-coral-200 p-4 text-xs text-coral-900 space-y-1.5">
            <p className="font-bold">No UPI ID configured yet</p>
            <p className="leading-relaxed">
              {receiverName} hasn&apos;t added a UPI ID in their Profile &amp; Payment Settings yet.
              You can pay them by cash or bank transfer, then click <strong>Mark as paid</strong>{' '}
              below so they can confirm receipt.
            </p>
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl bg-navy-50 border border-navy-100 p-3 text-xs text-navy-600">
          <Info className="w-4 h-4 text-navy-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Important:</strong> Opening a UPI app does not verify or complete the transfer
            in TripSync. After paying, click <strong>I have paid</strong> to notify {receiverName}{' '}
            for confirmation.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-navy-100">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              onMarkAsPaid();
            }}
          >
            I have paid
          </Button>
        </div>
      </div>
    </Modal>
  );
};
