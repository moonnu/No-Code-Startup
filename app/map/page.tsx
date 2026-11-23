import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { MapTabContent } from '@/components/map/MapTabContent';

export default function MapPage() {
  return (
    <AppShell showNav={true}>
      <MapTabContent />
    </AppShell>
  );
}
