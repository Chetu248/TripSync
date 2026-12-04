import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/query-client';
import { Toaster } from 'sonner';

export const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          className:
            '!rounded-xl !border-navy-100 !shadow-lifted !font-sans !text-sm',
          duration: 4000,
        }}
      />
    </QueryClientProvider>
  );
};
