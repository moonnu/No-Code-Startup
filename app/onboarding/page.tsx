import React, { Suspense } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingContent } from '@/components/auth/OnboardingContent';
import { Skeleton } from '@/components/common/Skeleton';

export default function OnboardingPage() {
  return (
    <AppShell showNav={false}>
      <Suspense
        fallback={
          <div className="p-6 space-y-4">
            <Skeleton className="w-1/2 h-8 rounded-xl" />
            <Skeleton className="w-full h-32 rounded-xl" />
          </div>
        }
      >
        <OnboardingContent />
      </Suspense>
    </AppShell>
  );
}
