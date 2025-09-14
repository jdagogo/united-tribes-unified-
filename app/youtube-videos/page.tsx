'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import styles from './youtube-videos.module.css';

// Helper function to get YouTube thumbnail URL
function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

interface VideoData {
  folder: string;
  title: string;
  channel?: string;
  duration?: string;
  video_id?: string;
  hasAnalysis?: boolean;
  analysisDate?: string;
}

type SortOption = 
  | 'title-asc'
  | 'title-desc'
  | 'artist-asc'
  | 'artist-desc'
  | 'date-newest'
  | 'date-oldest'
  | 'content-type'
  | 'source';

// Helper functions to extract information from video titles
function extractArtistOrSubject(video: VideoData): string {
  const title = video.title || video.folder;
  
  // Special cases for known formats
  if (title.includes('Beatles') || title.includes('beatles')) return 'Beatles';
  if (title.includes('Bob Dylan') || title.includes('bob_dylan')) return 'Bob Dylan';
  if (title.includes('John Lennon') || title.includes('john_lennon')) return 'John Lennon';
  if (title.includes('Paul McCartney') || title.includes('paul_mccartney')) return 'Paul McCartney';
  if (title.includes('Johnny Cash') || title.includes('johnny_cash')) return 'Johnny Cash';
  if (title.includes('Janis Joplin') || title.includes('janis_joplin')) return 'Janis Joplin';
  if (title.includes('Lou Reed') || title.includes('lou_reed')) return 'Lou Reed';
  if (title.includes('Tina Turner') || title.includes('tina_turner')) return 'Tina Turner';
  if (title.includes('Amy Winehouse') || title.includes('amy_winehouse')) return 'Amy Winehouse';
  if (title.includes('AC/DC') || title.includes('ac_dc')) return 'AC/DC';
  if (title.includes('Charlie Parker') || title.includes('charlie_parker')) return 'Charlie Parker';
  if (title.includes('Tupac') || title.includes('tupac')) return 'Tupac Shakur';
  if (title.includes('Timbaland') || title.includes('timbaland')) return 'Timbaland';
  if (title.includes('Questlove') || title.includes('questlove')) return 'Questlove';
  
  // Fallback: use first word or two
  const words = title.replace(/_/g, ' ').split(' ').filter(w => w.length > 2);
  return words.slice(0, 2).join(' ');
}

function extractContentType(video: VideoData): string {
  const title = (video.title || video.folder).toLowerCase();
  
  if (title.includes('documentary') || title.includes('doc')) return 'Documentary';
  if (title.includes('interview')) return 'Interview';
  if (title.includes('podcast') || title.includes('popcast') || title.includes('supreme')) return 'Podcast';
  if (title.includes('live') || title.includes('concert') || title.includes('performance')) return 'Live Performance';
  if (title.includes('lecture') || title.includes('panel')) return 'Lecture/Panel';
  if (title.includes('60 minutes') || title.includes('south bank show')) return 'TV Show';
  if (title.includes('music video')) return 'Music Video';
  if (title.includes('tribute') || title.includes('remembering') || title.includes('remember')) return 'Tribute';
  if (title.includes('analysis') || title.includes('review')) return 'Analysis/Review';
  if (title.includes('story') || title.includes('history')) return 'Story/History';
  
  return 'Video';
}

function extractSource(video: VideoData): string {
  const title = video.title || video.folder;
  const channel = video.channel || '';
  
  // Check channel metadata first
  if (channel) return channel;
  
  // Check title for known sources
  if (title.includes('NYT') || title.includes('New York Times')) return 'New York Times';
  if (title.includes('Fresh Air')) return 'Fresh Air';
  if (title.includes('Harvard')) return 'Harvard';
  if (title.includes('PBS')) return 'PBS';
  if (title.includes('Rock Hall') || title.includes('Rock and Roll Hall')) return 'Rock & Roll Hall of Fame';
  if (title.includes('SmartLess')) return 'SmartLess';
  if (title.includes('Questlove Supreme')) return 'Questlove Supreme';
  if (title.includes('60 Minutes')) return '60 Minutes';
  if (title.includes('South Bank Show')) return 'The South Bank Show';
  if (title.includes('Dick Cavett')) return 'The Dick Cavett Show';
  if (title.includes('Charlie Rose')) return 'Charlie Rose';
  if (title.includes('Jools Holland') || title.includes('Later with Jools')) return 'Later with Jools Holland';
  
  return 'Unknown Source';
}

// Debounce helper
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Search function to filter videos
function searchVideos(videos: VideoData[], searchTerm: string): VideoData[] {
  if (!searchTerm.trim()) return videos;
  
  const term = searchTerm.toLowerCase();
  return videos.filter(video => {
    // Search in title
    const title = (video.title || video.folder).toLowerCase();
    if (title.includes(term)) return true;
    
    // Search in folder name
    if (video.folder.toLowerCase().includes(term)) return true;
    
    // Search in channel/source
    const channel = video.channel?.toLowerCase() || '';
    if (channel.includes(term)) return true;
    
    // Search in extracted source
    const source = extractSource(video).toLowerCase();
    if (source.includes(term)) return true;
    
    // Search in artist/subject
    const artist = extractArtistOrSubject(video).toLowerCase();
    if (artist.includes(term)) return true;
    
    // Search in content type
    const contentType = extractContentType(video).toLowerCase();
    if (contentType.includes(term)) return true;
    
    return false;
  });
}

export default function YouTubeVideosPage() {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState<SortOption>('title-asc');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Color palette for fallback thumbnails
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#FD79A8', '#A29BFE', '#6C5CE7'];
  
  // Debounce search input
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        // Use our local API proxy to avoid CORS issues
        const response = await fetch('/api/youtube-videos', {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        });
        
        if (!response.ok) {
          throw new Error(`Failed to fetch videos: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        // Transform folders to video format
        const videoList = (data.folders || []).map((folder: any) => ({
          folder: folder.name,
          title: folder.metadata?.title || folder.name,
          channel: folder.metadata?.channel,
          duration: folder.metadata?.duration,
          video_id: folder.metadata?.video_id,
          hasAnalysis: folder.hasAnalysis,
          analysisDate: folder.analysisDate
        }));
        
        setVideos(videoList);
        setError(null);
      } catch (err) {
        console.error('Error fetching videos:', err);
        if (err instanceof TypeError && err.message.includes('Failed to fetch')) {
          setError('Cannot connect to YouTube Analysis Viewer. Please ensure it\'s running on port 3001.');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to fetch videos');
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchVideos();
  }, []);

  // Filter and sort the videos
  const filteredAndSortedVideos = useMemo(() => {
    if (!videos) return [];
    
    // First apply search filter
    const filtered = searchVideos(videos, debouncedSearchTerm);
    
    // Then apply sorting
    return [...filtered].sort((a, b) => {
      switch (sortOption) {
        case 'title-asc': {
          const titleA = (a.title || a.folder).toLowerCase();
          const titleB = (b.title || b.folder).toLowerCase();
          return titleA.localeCompare(titleB);
        }
        case 'title-desc': {
          const titleA = (a.title || a.folder).toLowerCase();
          const titleB = (b.title || b.folder).toLowerCase();
          return titleB.localeCompare(titleA);
        }
        case 'artist-asc': {
          const artistA = extractArtistOrSubject(a).toLowerCase();
          const artistB = extractArtistOrSubject(b).toLowerCase();
          return artistA.localeCompare(artistB);
        }
        case 'artist-desc': {
          const artistA = extractArtistOrSubject(a).toLowerCase();
          const artistB = extractArtistOrSubject(b).toLowerCase();
          return artistB.localeCompare(artistA);
        }
        case 'date-newest': {
          const dateA = a.analysisDate ? new Date(a.analysisDate).getTime() : 0;
          const dateB = b.analysisDate ? new Date(b.analysisDate).getTime() : 0;
          return dateB - dateA;
        }
        case 'date-oldest': {
          const dateA = a.analysisDate ? new Date(a.analysisDate).getTime() : 0;
          const dateB = b.analysisDate ? new Date(b.analysisDate).getTime() : 0;
          return dateA - dateB;
        }
        case 'content-type': {
          const typeA = extractContentType(a);
          const typeB = extractContentType(b);
          return typeA.localeCompare(typeB);
        }
        case 'source': {
          const sourceA = extractSource(a);
          const sourceB = extractSource(b);
          return sourceA.localeCompare(sourceB);
        }
        default:
          return 0;
      }
    });
  }, [videos, sortOption, debouncedSearchTerm]);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        Loading videos...
      </div>
    );
  }
  
  if (error) {
    return (
      <div className={styles.error}>
        <div className={styles.errorMessage}>Error: {error}</div>
        <button 
          onClick={() => {
            setError(null);
            setIsLoading(true);
            window.location.reload();
          }}
          className={styles.retryButton}
        >
          Retry
        </button>
      </div>
    );
  }
  
  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            <h1>YouTube Video Analysis Library</h1>
            <p>
              {debouncedSearchTerm ? (
                <>
                  {filteredAndSortedVideos.length} of {videos.length} videos found
                </>
              ) : (
                <>{videos.length} videos with transcripts and AI-powered analysis</>
              )}
            </p>
          </div>
          <div className={styles.headerRight}>
            <div className={styles.searchContainer}>
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Search videos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  className={styles.clearButton}
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                >
                  <svg className={styles.clearIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
            <div className={styles.sortContainer}>
              <label htmlFor="sort-select" className={styles.sortLabel}>Sort by:</label>
              <select 
                id="sort-select"
                className={styles.sortSelect}
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value as SortOption)}
              >
                <option value="title-asc">Title (A-Z)</option>
                <option value="title-desc">Title (Z-A)</option>
                <option value="artist-asc">Artist/Subject (A-Z)</option>
                <option value="artist-desc">Artist/Subject (Z-A)</option>
                <option value="date-newest">Date Added (Newest First)</option>
                <option value="date-oldest">Date Added (Oldest First)</option>
                <option value="content-type">Content Type</option>
                <option value="source">Source</option>
              </select>
            </div>
            <div className={styles.navButtons}>
              <Link href="/" className={styles.navButton}>
                ← Back to Hub
              </Link>
              <Link href="/search/enhanced" className={`${styles.navButton} ${styles.secondary}`}>
                🔍 Enhanced Search
              </Link>
            </div>
          </div>
        </div>
      </header>

      {filteredAndSortedVideos.length === 0 && debouncedSearchTerm ? (
        <div className={styles.noResults}>
          <h3>No videos found</h3>
          <p>Try adjusting your search terms</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filteredAndSortedVideos.map((video, index) => {
            const colorIndex = index % colors.length;
            
            return (
              <div key={video.folder} className={styles.card}>
                <Link href={`/youtube-video/${video.folder}`} className={styles.thumbnailLink}>
                  <div className={styles.thumbnail}>
                    {video.video_id ? (
                      <>
                        <img
                          src={getYouTubeThumbnail(video.video_id)}
                          alt={video.title}
                          className={styles.thumbnailImage}
                          loading="lazy"
                          onError={(e) => {
                            const img = e.target as HTMLImageElement;
                            // Try fallback URLs
                            if (img.src.includes('hqdefault')) {
                              img.src = `https://img.youtube.com/vi/${video.video_id}/0.jpg`;
                            } else if (img.src.includes('/0.jpg')) {
                              img.src = `https://img.youtube.com/vi/${video.video_id}/sddefault.jpg`;
                            } else {
                              // Hide image and show fallback
                              img.style.display = 'none';
                              const fallback = img.nextElementSibling as HTMLElement;
                              if (fallback) fallback.style.display = 'flex';
                            }
                          }}
                        />
                        <div 
                          className={styles.thumbnailFallback}
                          style={{ display: 'none', backgroundColor: colors[colorIndex] }}
                        >
                          {video.title.substring(0, 2).toUpperCase()}
                        </div>
                      </>
                    ) : (
                      <div 
                        className={styles.thumbnailFallback}
                        style={{ backgroundColor: colors[colorIndex] }}
                      >
                        {video.title.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    
                    <div className={styles.playOverlay}>
                      <button className={styles.playButton}>
                        <svg className={styles.playIcon} viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </button>
                    </div>
                    
                    {video.duration && video.duration !== 'Unknown' && (
                      <div className={styles.durationBadge}>
                        <svg className={styles.clockIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        {video.duration}
                      </div>
                    )}
                  </div>
                </Link>
                
                <div className={styles.cardContent}>
                  <h3 className={styles.title}>{video.title}</h3>
                  {video.channel && (
                    <p className={styles.channel}>{video.channel}</p>
                  )}
                  <div className={styles.metadata}>
                    <span>{extractContentType(video)}</span>
                    {video.hasAnalysis && <span>• Interactive</span>}
                  </div>
                  <Link href={`/youtube-video/${video.folder}`} className={styles.viewButton}>
                    View Analysis
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}