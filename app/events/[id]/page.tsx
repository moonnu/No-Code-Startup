import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEventById } from '@/lib/events';
import { AppShell } from '@/components/layout/AppShell';
import { EventDetailClient } from '@/components/events/EventDetailClient';
import { normalizeImageUrl } from '@/lib/utils/image';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const event = await getEventById(decodedId);

  if (!event) {
    return {
      title: '행사를 찾을 수 없습니다 - 오늘뭐해',
    };
  }

  const ogImage = normalizeImageUrl(event.imageUrl) || undefined;

  return {
    title: `${event.title} - 오늘뭐해`,
    description: event.description?.slice(0, 120) || `${event.venue || event.district}에서 진행되는 무료 문화행사`,
    openGraph: {
      title: `${event.title} - 오늘뭐해`,
      description: event.description?.slice(0, 120) || `${event.venue || event.district}에서 진행되는 무료 문화행사`,
      images: ogImage ? [{ url: ogImage }] : [],
    },
  };
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const event = await getEventById(decodedId);

  if (!event) {
    notFound();
  }

  return (
    <AppShell showNav={false}>
      <EventDetailClient event={event} />
    </AppShell>
  );
}
