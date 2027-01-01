import { cn } from '@/lib/cn';

interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-14 h-14 text-base',
};

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export const Avatar = ({ name, src, size = 'sm', className }: AvatarProps) => {
  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        referrerPolicy="no-referrer"
        className={cn(
          'rounded-full object-cover border border-navy-100 shrink-0 bg-sand-100',
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'rounded-full bg-teal-700 text-white flex items-center justify-center font-bold shrink-0 select-none',
        SIZE_CLASSES[size],
        className
      )}
      aria-label={name || 'User avatar'}
    >
      {getInitials(name)}
    </div>
  );
};
