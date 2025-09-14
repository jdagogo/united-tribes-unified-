'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';

interface VideoData {
  folder: string;
  metadata?: {
    title?: string;
    video_id?: string;
    youtube_url?: string;
    channel?: string;
    duration?: string;
  };
  hasTranscript: boolean;
  hasAnalysis: boolean;
  transcript?: string;
  analysis?: string;
}

export default function YouTubeVideoViewer({ videoName }: { videoName: string }) {
  const [videoData, setVideoData] = useState<VideoData | null>(null);
  const [activeTab, setActiveTab] = useState<'transcript' | 'analysis'>('transcript');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const playerRef = useRef<any>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch video data from the YouTube Analysis API
    const fetchVideoData = async () => {
      try {
        // Using our local API proxy to avoid CORS issues
        const response = await fetch(`/api/youtube-video/${videoName}`);
        if (!response.ok) throw new Error('Video not found');
        const data = await response.json();
        
        // Fetch transcript if available
        if (data.hasTranscript) {
          try {
            const transcriptResponse = await fetch(`/api/youtube-video/${videoName}/transcript`);
            if (transcriptResponse.ok) {
              const transcriptData = await transcriptResponse.json();
              data.transcript = transcriptData.text || JSON.stringify(transcriptData, null, 2);
            }
          } catch (err) {
            console.error('Failed to fetch transcript:', err);
          }
        }
        
        // Fetch analysis if available
        if (data.hasAnalysis) {
          try {
            const analysisResponse = await fetch(`/api/youtube-video/${videoName}/analysis`);
            if (analysisResponse.ok) {
              const analysisData = await analysisResponse.json();
              data.analysis = typeof analysisData === 'string' 
                ? analysisData 
                : `<pre>${JSON.stringify(analysisData, null, 2)}</pre>`;
            }
          } catch (err) {
            console.error('Failed to fetch analysis:', err);
          }
        }
        
        setVideoData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load video');
      } finally {
        setIsLoading(false);
      }
    };

    fetchVideoData();
  }, [videoName]);

  useEffect(() => {
    // Load YouTube player if video has metadata
    if (videoData?.metadata?.video_id && playerContainerRef.current) {
      const loadYouTubeAPI = () => {
        if (!window.YT) {
          const tag = document.createElement('script');
          tag.src = 'https://www.youtube.com/iframe_api';
          document.body.appendChild(tag);
          
          window.onYouTubeIframeAPIReady = () => {
            createPlayer();
          };
        } else {
          createPlayer();
        }
      };

      const createPlayer = () => {
        if (playerContainerRef.current && window.YT) {
          playerRef.current = new window.YT.Player(playerContainerRef.current, {
            videoId: videoData.metadata!.video_id,
            width: '100%',
            height: '450',
            playerVars: {
              autoplay: 0,
              modestbranding: 1,
              rel: 0
            }
          });
        }
      };

      loadYouTubeAPI();
    }
  }, [videoData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading video...</div>
      </div>
    );
  }

  if (error || !videoData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="text-red-500 text-lg mb-4">{error || 'Video not found'}</div>
        <Link href="/youtube-videos" className="text-blue-500 hover:underline">
          Back to video list
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <Link href="/youtube-videos" className="text-blue-500 hover:underline mb-4 inline-block">
          ← Back to videos
        </Link>
        <h1 className="text-3xl font-bold mb-2">
          {videoData.metadata?.title || videoName.replace(/_/g, ' ')}
        </h1>
        {videoData.metadata?.channel && (
          <p className="text-gray-600">Channel: {videoData.metadata.channel}</p>
        )}
      </div>

      {/* Video Player */}
      {videoData.metadata?.video_id && (
        <div className="mb-8 bg-black rounded-lg overflow-hidden">
          <div ref={playerContainerRef} />
        </div>
      )}

      {/* Content Tabs */}
      <div className="bg-white rounded-lg shadow-lg">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('transcript')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'transcript'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
            disabled={!videoData.hasTranscript}
          >
            Transcript
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'analysis'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
            disabled={!videoData.hasAnalysis}
          >
            Analysis
          </button>
        </div>

        <div className="p-6 max-h-[600px] overflow-y-auto">
          {activeTab === 'transcript' && videoData.transcript && (
            <div className="prose max-w-none">
              <pre className="whitespace-pre-wrap font-sans text-sm">
                {videoData.transcript}
              </pre>
            </div>
          )}
          {activeTab === 'analysis' && videoData.analysis && (
            <div className="prose max-w-none">
              <div dangerouslySetInnerHTML={{ __html: videoData.analysis }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}