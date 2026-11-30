import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ResetPasswordContent } from '@/components/auth/ResetPasswordContent';

export default function ResetPasswordPage() {
  return (
    <AppShell showNav={false}>
      <ResetPasswordContent />
    </AppShell>
  );
}
