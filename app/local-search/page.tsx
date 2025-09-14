'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import EmbeddedVideoPlayer, { VideoPlayerHandle } from '../../components/EmbeddedVideoPlayer';
import styles from '../unified-search/page.module.css';

interface VideoMatch {
  folder: string;
  title: string;
  relevance: number;
  matchType: 'direct' | 'entity' | 'context' | 'deep_search';
  evidence: string;
  url?: string;
  metadata?: {
    video_id?: string;
    channel?: string;
    duration?: string;
  };
  timestamp?: number;
  highlights?: Array<{
    time: number;
    text: string;
    type?: string;
    content?: string;
    entity?: string;
  }>;
}

interface LocalDataLakeResult {
  dataLake: {
    narrative: string;
    connections: {
      direct_connections: Array<{
        entity: string;
        connection_count: number;
        top_connections: Array<{
          target: string;
          type: string;
          evidence: string;
          confidence: number;
        }>;
      }>;
    };
    entities: string[];
  };
  videos: VideoMatch[];
  deepSearch?: {
    query: string;
    totalResults: number;
    results: {
      bookExcerpts: any[];
      videoTranscripts: any[];
      analyses: any[];
    };
  };
}

export default function LocalSearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocalDataLakeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<VideoMatch | null>(null);
  const [selectedExcerpt, setSelectedExcerpt] = useState<any>(null);
  const router = useRouter();
  const videoPlayerRef = useRef<VideoPlayerHandle>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      // Call our local data lake API
      const response = await fetch('/api/local-data-lake/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });

      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      
      // Also call deep search for transcripts
      const deepSearchResponse = await fetch('/api/data-lake/deep-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entities: data.dataLake.entities || [],
          originalQuery: query,
          bookExcerpts: data.dataLake.connections.direct_connections
            .flatMap((conn: any) => conn.top_connections || [])
        })
      });

      if (deepSearchResponse.ok) {
        const deepSearchData = await deepSearchResponse.json();
        data.deepSearch = deepSearchData;
      }

      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVideoSelect = (video: VideoMatch) => {
    setSelectedVideo(video);
    setSelectedExcerpt(null);
  };

  const handleFullView = (videoFolder: string) => {
    router.push(`/youtube-video/${videoFolder}`);
  };

  const handleExcerptSelect = (excerpt: any) => {
    setSelectedExcerpt(excerpt);
    setSelectedVideo(null);
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Link href="/" className={styles.backLink}>
          ← Back to Home
        </Link>
        <h1 className={styles.title}>Local Data Lake Search</h1>
        <p className={styles.subtitle}>
          Search your unified knowledge base with AI-powered insights
        </p>
      </div>

      <form onSubmit={handleSearch} className={styles.searchForm}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about relationships, connections, or topics..."
          className={styles.searchInput}
        />
        <button type="submit" className={styles.searchButton} disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      <div className={styles.contentWrapper}>
        <div className={styles.resultsPanel}>
          {loading && (
            <div className={styles.loading}>
              <div className={styles.spinner}></div>
              <p>Searching your local data lake...</p>
            </div>
          )}

          {results && !loading && (
            <div className={styles.results}>
              <div className={styles.resultHeader}>
                <h2>Results for "{query}"</h2>
                {results.deepSearch && (
                  <span className={styles.resultCount}>
                    {results.deepSearch.totalResults} total results found
                  </span>
                )}
              </div>

              {/* Book Excerpts - Only show relevant ones */}
              {results.dataLake.connections?.direct_connections?.length > 0 && (
                <div className={styles.resultCard} style={{ 
                  backgroundColor: '#fce4ec',
                  border: '2px solid #c2185b',
                  padding: '20px',
                  marginBottom: '20px'
                }}>
                  <h3 style={{ 
                    color: '#7b1fa2', 
                    marginBottom: '15px',
                    fontSize: '1.3rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    📚 Book Excerpts & Evidence
                  </h3>
                  {results.dataLake.connections.direct_connections.map((conn: any) => 
                    conn.top_connections?.filter((tc: any) => tc.evidence && tc.evidence.length > 50)
                      .map((tc: any, idx: number) => {
                        const excerptData = {
                          entity: conn.entity,
                          target: tc.target,
                          type: tc.type,
                          evidence: tc.evidence,
                          fullConnection: conn
                        };
                        const isSelected = selectedExcerpt?.evidence === tc.evidence;
                        
                        return (
                          <div 
                            key={`${conn.entity}-${idx}`} 
                            onClick={() => handleExcerptSelect(excerptData)}
                            style={{
                              backgroundColor: isSelected ? '#e1bee7' : 'white',
                              padding: '15px',
                              borderRadius: '8px',
                              marginBottom: '15px',
                              boxShadow: isSelected ? '0 4px 8px rgba(0,0,0,0.2)' : '0 2px 4px rgba(0,0,0,0.1)',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              border: isSelected ? '2px solid #7b1fa2' : '1px solid transparent'
                            }}
                          >
                            <div style={{
                              fontSize: '1rem',
                              color: '#7b1fa2',
                              fontWeight: 'bold',
                              marginBottom: '8px'
                            }}>
                              {conn.entity} → {tc.target}
                              <span style={{ 
                                fontSize: '0.8rem', 
                                marginLeft: '10px',
                                color: '#666'
                              }}>
                                (Click to read more)
                              </span>
                            </div>
                            <blockquote style={{
                              borderLeft: '4px solid #7b1fa2',
                              paddingLeft: '15px',
                              margin: '10px 0',
                              fontStyle: 'italic',
                              color: '#424242',
                              lineHeight: '1.6',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: '-webkit-box',
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: 'vertical'
                            }}>
                              "{tc.evidence}"
                            </blockquote>
                          </div>
                        );
                      })
                  ).flat()}
                </div>
              )}

              {/* Knowledge Graph Narrative */}
              {results.dataLake.narrative && (
                <div className={styles.resultCard} style={{ 
                  backgroundColor: '#e8f4fd',
                  border: '2px solid #1976d2',
                  padding: '20px'
                }}>
                  <h3 style={{ 
                    color: '#1976d2', 
                    marginBottom: '15px',
                    fontSize: '1.4rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    🎓 Local Knowledge Graph Analysis
                  </h3>
                  <div style={{ 
                    backgroundColor: 'white',
                    padding: '15px',
                    borderRadius: '8px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}>
                    {results.dataLake.narrative.split('\n\n').map((para: string, idx: number) => (
                      <p key={idx} style={{ 
                        lineHeight: '1.8', 
                        color: '#212529',
                        marginBottom: idx < results.dataLake.narrative.split('\n\n').length - 1 ? '15px' : '0',
                        fontSize: '1.05rem'
                      }}>
                        {para}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Deep Search Results */}
              {results.deepSearch && results.deepSearch.results && (
                <div className={styles.resultCard} style={{
                  backgroundColor: '#e8f5e9',
                  border: '2px solid #4caf50',
                  padding: '20px',
                  marginBottom: '20px'
                }}>
                  <h3 style={{ 
                    color: '#2e7d32', 
                    marginBottom: '15px',
                    fontSize: '1.3rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}>
                    🎯 Deep Search Results - Found {results.deepSearch.totalResults} Relevant Passages
                  </h3>
                  
                  {results.deepSearch.results.videoTranscripts?.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ color: '#388e3c', marginBottom: '10px' }}>
                        📹 From Video Transcripts:
                      </h4>
                      {(() => {
                        // Group results by video
                        const videoGroups = results.deepSearch.results.videoTranscripts.reduce((acc: any, result: any) => {
                          const videoKey = result.videoFolder || result.source;
                          if (!acc[videoKey]) {
                            acc[videoKey] = {
                              folder: result.videoFolder || result.source.toLowerCase().replace(/ /g, '_'),
                              title: result.videoTitle || result.source,
                              videoId: result.videoId,
                              timestamps: []
                            };
                          }
                          acc[videoKey].timestamps.push({
                            time: result.timestamp || 0,
                            text: `"${result.entity}" mentioned`,
                            content: result.content,
                            entity: result.entity
                          });
                          return acc;
                        }, {});
                        
                        // Show unique videos with all their timestamps
                        return Object.values(videoGroups).slice(0, 3).map((video: any, idx: number) => (
                          <div 
                            key={idx} 
                            onClick={() => {
                              // Create a video match object with ALL timestamps as highlights
                              const videoMatch = {
                                folder: video.folder,
                                title: video.title,
                                relevance: 85,
                                matchType: 'deep_search' as const,
                                evidence: `Deep search found multiple mentions`,
                                timestamp: video.timestamps[0]?.time || 0,
                                highlights: video.timestamps,
                                metadata: {
                                  video_id: video.videoId,
                                  channel: null,
                                  duration: null
                                }
                              };
                              console.log('🎬 Selecting video with', video.timestamps.length, 'timestamps');
                              handleVideoSelect(videoMatch);
                            }}
                            style={{
                              backgroundColor: 'white',
                              padding: '12px',
                              borderRadius: '6px',
                              marginBottom: '10px',
                              borderLeft: '4px solid #66bb6a',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#f1f8e9';
                              e.currentTarget.style.transform = 'translateX(5px)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'white';
                              e.currentTarget.style.transform = 'translateX(0)';
                            }}
                          >
                            <div style={{ 
                              fontWeight: 'bold',
                              color: '#1b5e20',
                              marginBottom: '5px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '5px'
                            }}>
                              🎬 {video.title}
                            </div>
                            <div style={{
                              fontSize: '0.9rem',
                              color: '#424242',
                              marginBottom: '8px'
                            }}>
                              Found {video.timestamps.length} mention{video.timestamps.length > 1 ? 's' : ''}:
                            </div>
                            <div style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: '8px'
                            }}>
                              {video.timestamps.slice(0, 3).map((ts: any, tsIdx: number) => (
                                <div 
                                  key={tsIdx}
                                  style={{
                                    backgroundColor: '#e8f5e9',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    fontSize: '0.85rem',
                                    color: '#2e7d32',
                                    fontWeight: 'bold'
                                  }}
                                >
                                  ⏱ {Math.floor(ts.time / 60)}:{(ts.time % 60).toString().padStart(2, '0')} - {ts.text}
                                </div>
                              ))}
                              {video.timestamps.length > 3 && (
                                <div style={{
                                  fontSize: '0.85rem',
                                  color: '#66bb6a',
                                  fontStyle: 'italic'
                                }}>
                                  +{video.timestamps.length - 3} more...
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* Matching Videos */}
              {results.videos?.length > 0 && (
                <div className={styles.videoResults}>
                  <h3 className={styles.sectionTitle}>Matching Videos ({results.videos.length})</h3>
                  {results.videos.map((video, idx) => {
                    const isSelected = selectedVideo?.folder === video.folder;
                    return (
                      <div
                        key={idx}
                        className={`${styles.resultCard} ${isSelected ? styles.selected : ''}`}
                        onClick={() => handleVideoSelect(video)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className={styles.resultHeader}>
                          <h3 className={styles.resultTitle}>{video.title}</h3>
                          <span className={styles.relevanceScore}>
                            {video.relevance}% match
                          </span>
                        </div>
                        
                        <div className={styles.contexts}>
                          <div className={styles.contextItem}>
                            <span className={styles.contextLabel}>
                              {video.matchType}:
                            </span>
                            <span className={styles.contextValue}>
                              {video.evidence}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className={styles.videoPanel}>
          <div className={styles.videoPanelHeader}>
            <h2>Content Viewer</h2>
          </div>
          
          <div className={styles.videoPanelContent}>
            {selectedVideo ? (
              <>
                <EmbeddedVideoPlayer
                  ref={videoPlayerRef}
                  videoId={selectedVideo.metadata?.video_id || selectedVideo.folder}
                  title={selectedVideo.title}
                  startTime={selectedVideo.timestamp || 0}
                  highlights={selectedVideo.highlights || []}
                  onFullView={() => handleFullView(selectedVideo.folder)}
                />
                
                <div className={styles.videoInfo}>
                  <div style={{ marginTop: '20px' }}>
                    <h3>Match Information</h3>
                    <p>Type: {selectedVideo.matchType}</p>
                    <p>Evidence: {selectedVideo.evidence}</p>
                    <p>Relevance: {selectedVideo.relevance}%</p>
                  </div>
                </div>
              </>
            ) : selectedExcerpt ? (
              <div style={{ padding: '20px' }}>
                <h3 style={{ color: '#7b1fa2', marginBottom: '15px' }}>
                  {selectedExcerpt.entity} → {selectedExcerpt.target}
                </h3>
                <div style={{
                  backgroundColor: '#fce4ec',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '1px solid #f8bbd0'
                }}>
                  <p style={{ 
                    fontStyle: 'italic',
                    lineHeight: '1.8',
                    color: '#424242',
                    fontSize: '1.1rem'
                  }}>
                    "{selectedExcerpt.evidence}"
                  </p>
                  <div style={{ marginTop: '15px', color: '#757575' }}>
                    <p>Connection Type: {selectedExcerpt.type}</p>
                    {selectedExcerpt.fullConnection && (
                      <p>Total Connections: {selectedExcerpt.fullConnection.connection_count}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className={styles.placeholderContent}>
                <p>Select a video or book excerpt to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}