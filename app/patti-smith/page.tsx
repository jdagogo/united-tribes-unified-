'use client';

import dynamic from 'next/dynamic';

// Dynamically import to avoid SSR issues - handle named export
const PaginatedBookViewer = dynamic(
  () => import('@/components/paginated-book-viewer').then(mod => ({ default: mod.PaginatedBookViewer })),
  { ssr: false }
);

export default function PattiSmithPage() {
  return <PaginatedBookViewer transcriptId="just-kids" />;
}