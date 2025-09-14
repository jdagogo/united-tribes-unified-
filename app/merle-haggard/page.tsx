'use client';

import dynamic from 'next/dynamic';

// Dynamically import to avoid SSR issues
const AutoSyncChapters = dynamic(
  () => import('@/components/auto-sync-chapters'),
  { ssr: false }
);

export default function MerleHaggardPage() {
  return <AutoSyncChapters />;
}