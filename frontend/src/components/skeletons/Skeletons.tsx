import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'card' | 'image' | 'circle';
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, variant = 'text', ...props }) => {
  const baseStyles = 'animate-pulse bg-neutral-200/70';

  const variants = {
    text: 'h-4 w-full rounded-none',
    circle: 'h-12 w-12 rounded-full',
    card: 'h-64 w-full rounded-none',
    image: 'h-96 w-full rounded-none',
  };

  return (
    <div
      className={twMerge(clsx(baseStyles, variants[variant], className))}
      {...props}
    />
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="border border-luxury-border/40 p-6 space-y-4">
      <Skeleton variant="image" className="h-48" />
      <Skeleton variant="text" className="w-2/3 h-5" />
      <Skeleton variant="text" className="w-1/2 h-3" />
      <Skeleton variant="text" className="w-full h-4 mt-2" />
    </div>
  );
};

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 w-full p-2">
      <div className="flex justify-between items-center">
        <Skeleton variant="text" className="w-1/3 h-8" />
        <Skeleton variant="text" className="w-24 h-10" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-luxury-border/40 p-6 space-y-3 bg-white">
          <Skeleton variant="text" className="w-1/2 h-4" />
          <Skeleton variant="text" className="w-3/4 h-8" />
        </div>
        <div className="border border-luxury-border/40 p-6 space-y-3 bg-white">
          <Skeleton variant="text" className="w-1/2 h-4" />
          <Skeleton variant="text" className="w-3/4 h-8" />
        </div>
        <div className="border border-luxury-border/40 p-6 space-y-3 bg-white">
          <Skeleton variant="text" className="w-1/2 h-4" />
          <Skeleton variant="text" className="w-3/4 h-8" />
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton variant="text" className="w-full h-12" />
        <Skeleton variant="text" className="w-full h-12" />
        <Skeleton variant="text" className="w-full h-12" />
      </div>
    </div>
  );
};

export default Skeleton;
