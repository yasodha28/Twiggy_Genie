import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface FoodImageProps {
  src: string;
  alt: string;
  className?: string;
  title?: string;
}

export function FoodImage({ src, alt, className = 'w-full h-full object-cover', title }: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`bg-[#E6ECE7] flex flex-col items-center justify-center p-4 text-center ${className}`}>
        <Utensils className="w-6 h-6 text-[#1B4D3E] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#3A4741] line-clamp-2">{title || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
