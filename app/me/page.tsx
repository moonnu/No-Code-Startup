import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { MyActivityContent } from '@/components/me/MyActivityContent';

export default function MePage() {
  return (
    <AppShell showNav={true}>
      <MyActivityContent />
    </AppShell>
  );
}
