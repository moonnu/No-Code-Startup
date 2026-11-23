import React from 'react';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse bg-slate-200/80 rounded ${className}`} />;
}

export function EventCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-3">
      <Skeleton className="w-full h-44 rounded-xl" />
      <div className="flex gap-2">
        <Skeleton className="w-12 h-5 rounded-full" />
        <Skeleton className="w-16 h-5 rounded-md" />
      </div>
      <Skeleton className="w-4/5 h-6 rounded" />
      <div className="space-y-1.5 pt-1">
        <Skeleton className="w-3/5 h-4 rounded" />
        <Skeleton className="w-2/5 h-4 rounded" />
      </div>
    </div>
  );
}
