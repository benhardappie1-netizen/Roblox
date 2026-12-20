import type { DisplayNameBadge } from '../types';

export function RobloxPlusSquareIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Outer rounded-square frame open near bottom-left */}
      <path
        d="M3.5 20V5.2C3.5 4.26 4.26 3.5 5.2 3.5H18.8C19.74 3.5 20.5 4.26 20.5 5.2V18.8C20.5 19.74 19.74 20.5 18.8 20.5H12.4"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Inner geometric P mark */}
      <path
        d="M7.9 20.5V9.2C7.9 8.59 8.39 8.1 9 8.1H14.8C15.41 8.1 15.9 8.59 15.9 9.2V14.8C15.9 15.41 15.41 15.9 14.8 15.9H11.9"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RobloxVerifiedSquareIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(14 12 12)">
        <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="2.6" fill="#0066FF" />
        <path
          d="M7.7 12.2L10.7 15.2L16.4 9.1"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

interface DisplayNameBadgeIconProps {
  badge?: DisplayNameBadge;
  className?: string;
}

export function DisplayNameBadgeIcon({
  badge = 'plus',
  className = 'w-4 h-4 shrink-0',
}: DisplayNameBadgeIconProps) {
  if (badge === 'none') return null;
  if (badge === 'verified') {
    return <RobloxVerifiedSquareIcon className={className} />;
  }
  return <RobloxPlusSquareIcon className={`${className} text-neutral-900 dark:text-white`} />;
}
