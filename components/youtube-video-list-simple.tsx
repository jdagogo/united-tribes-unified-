'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface VideoMetadata {
  folder: string;
  title: string;
  channel?: string;
  duration?: string;
  video_id?: string;
}

export default function YouTubeVideoListSimple() {
  const [videos, setVideos] = useState<VideoMetadata[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        console.log('Starting fetch...');
        const response = await fetch('http://localhost:3001/api/videos');
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Got data:', data);
        
        // Transform folders to video format
        const videoList = (data.folders || []).map((folder: any) => ({
          folder: folder.name,
          title: folder.metadata?.title || folder.name,
          channel: folder.metadata?.channel,
          duration: folder.metadata?.duration,
          video_id: folder.metadata?.video_id
        }));
        
        console.log(`Loaded ${videoList.length} videos`);
        setVideos(videoList);
        setError(null);
      } catch (err) {
        console.error('Error fetching videos:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch videos');
        setVideos([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchVideos();
  }, []);

  const filteredVideos = videos.filter(video =>
    video.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (video.channel && video.channel.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading videos from API...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <Link href="/" className="text-blue-500 hover:underline mb-4 inline-block">
          ← Back to Media Hub
        </Link>
        <h1 className="text-3xl font-bold mb-4">YouTube Video Analysis Library</h1>
        <p className="text-gray-600 mb-6">
          Browse and analyze {videos.length} videos with transcripts and AI-powered insights
        </p>

        {/* Search Bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search videos by title or channel..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Video Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVideos.map((video) => (
          <Link
            key={video.folder}
            href={`/youtube-video/${video.folder}`}
            className="block bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow overflow-hidden"
          >
            <div className="p-4">
              <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                {video.title}
              </h3>
              {video.channel && (
                <p className="text-sm text-gray-600 mb-1">
                  {video.channel}
                </p>
              )}
              {video.duration && (
                <p className="text-sm text-gray-500">
                  Duration: {video.duration}
                </p>
              )}
            </div>
            <div className="bg-gray-50 px-4 py-2 border-t">
              <span className="text-sm text-blue-600">View transcript & analysis →</span>
            </div>
          </Link>
        ))}
      </div>

      {filteredVideos.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No videos found matching "{searchQuery}"</p>
        </div>
      )}
    </div>
  );
}