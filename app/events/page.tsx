import React, { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { EventListContent } from '@/components/events/EventListContent';
import { EventCardSkeleton } from '@/components/common/Skeleton';

export default function EventsPage() {
  return (
    <AppShell showNav={true}>
      <Suspense
        fallback={
          <div className="p-4 space-y-3">
            <EventCardSkeleton />
            <EventCardSkeleton />
          </div>
        }
      >
        <EventListContent initialViewMode="list" />
      </Suspense>
    </AppShell>
  );
}
