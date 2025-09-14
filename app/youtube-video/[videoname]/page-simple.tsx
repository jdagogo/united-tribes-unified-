'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';

const YouTubeVideoViewer = dynamic(
  () => import('@/components/youtube-video-viewer'),
  { ssr: false }
);

export default function YouTubeVideoPage() {
  const params = useParams();
  const videoName = params.videoname as string;
  
  return <YouTubeVideoViewer videoName={videoName} />;
}