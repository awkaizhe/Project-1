import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

/** Profile picture with a neutral user icon when there is no photo or the photo file cannot be loaded. */
export const Avatar: React.FC<{ src?: string | null; name?: string; className?: string }> = ({ src, name, className = 'w-10 h-10 rounded-full' }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <span role="img" aria-label={name || 'User'} className={`${className} bg-stone-200 text-stone-500 border border-stone-200 flex items-center justify-center shrink-0 overflow-hidden`}>
        <User className="w-1/2 h-1/2" />
      </span>
    );
  }
  return <img src={src} alt={name || 'User'} onError={() => setFailed(true)} className={`${className} object-cover border border-stone-200 shrink-0`} />;
};
