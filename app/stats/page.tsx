import React from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { StatsContent } from '@/components/stats/StatsContent';

export const metadata: Metadata = {
  title: '핵심 지표 | 오늘뭐해',
  robots: { index: false, follow: false },
};

/** 린 캔버스 핵심 지표 (발표·운영용). 하단 탭에는 노출하지 않고 /stats 주소로만 들어온다 */
export default function StatsPage() {
  return (
    <AppShell showNav={false}>
      <StatsContent />
    </AppShell>
  );
}
