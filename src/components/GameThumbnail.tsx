import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';

interface GameThumbnailProps {
  thumbnailUrl: string | null;
  title: string;
  className?: string;
}

export function GameThumbnail({ thumbnailUrl, title, className = '' }: GameThumbnailProps) {
  const [failed, setFailed] = useState(false);

  if (thumbnailUrl && !failed) {
    return (
      <img
        src={thumbnailUrl}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#272A33] to-[#14161A] ${className}`}
    >
      <div className="flex flex-col items-center gap-2 px-4 text-center text-neutral-300">
        <Gamepad2 className="w-7 h-7 opacity-70" />
        <span className="font-display font-semibold text-xs line-clamp-2 max-w-[180px]">
          {title}
        </span>
      </div>
    </div>
  );
}
