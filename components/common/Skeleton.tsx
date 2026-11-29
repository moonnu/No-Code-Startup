import React from 'react';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse bg-surface rounded ${className}`} />;
}

/** 가로형 리스트 카드 스켈레톤 */
export function EventCardSkeleton() {
  return (
    <div className="flex gap-4 py-4 w-full">
      <Skeleton className="w-[112px] h-[112px] rounded-xl shrink-0" />
      <div className="flex-1 space-y-2.5 pt-1">
        <Skeleton className="w-4/5 h-5 rounded-md" />
        <Skeleton className="w-3/5 h-4 rounded-md" />
        <Skeleton className="w-2/5 h-4 rounded-md" />
        <Skeleton className="w-10 h-5 rounded-md" />
      </div>
    </div>
  );
}

/** 홈 추천용 큰 카드 스켈레톤 */
export function FeaturedCardSkeleton() {
  return (
    <div className="w-[260px] shrink-0 space-y-3">
      <Skeleton className="w-full aspect-[4/3] rounded-2xl" />
      <Skeleton className="w-4/5 h-5 rounded-md" />
      <Skeleton className="w-3/5 h-4 rounded-md" />
    </div>
  );
}
