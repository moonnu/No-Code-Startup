import { AppShell } from '@/components/layout/AppShell';
import { HomeContent } from '@/components/home/HomeContent';

export default function Home() {
  return (
    <AppShell showNav={true}>
      <HomeContent />
    </AppShell>
  );
}
