'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import EmbeddedVideoPlayer, { VideoPlayerHandle } from '../../components/EmbeddedVideoPlayer';
import styles from './page.module.css';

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

interface DataLakeResult {
  query: string;
  dataLake: {
    narrative: string;
    connections: any;
    recommendations: any;
    insights: any;
  };
  localDataLake?: {
    entities: any[];
    connections: any[];
    mentions: any[];
  };
  deepSearch?: {
    results: {
      bookExcerpts: any[];
      videoTranscripts: any[];
      analyses: any[];
    };
    totalResults: number;
  };
  videos: VideoMatch[];
}

export default function DataLakeSearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<DataLakeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<VideoMatch | null>(null);
  const [selectedExcerpt, setSelectedExcerpt] = useState<any>(null);
  const [triggerSearch, setTriggerSearch] = useState(false);
  const videoPlayerRef = useRef<VideoPlayerHandle>(null);
  const router = useRouter();

  const performSearch = async () => {
    if (!query.trim() || query.trim().length < 2) {
      setResults(null);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/unified-data-lake/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query, includeVideos: true }),
      });
      
      if (!response.ok) {
        throw new Error('Search failed');
      }
      
      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
      setResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.length >= 2) {
      e.preventDefault();
      performSearch();
    }
  };

  const handleVideoSelect = (video: VideoMatch) => {
    setSelectedVideo(video);
    setSelectedExcerpt(null); // Clear book excerpt when video selected
  };

  const handleFullView = (videoFolder: string) => {
    router.push(`/youtube-video/${videoFolder}`);
  };

  const handleExcerptSelect = (excerpt: any) => {
    setSelectedExcerpt(excerpt);
    setSelectedVideo(null); // Clear video when excerpt selected
  };

  const handleEntityClick = (entity: string) => {
    setQuery(entity);
    setTriggerSearch(true);
  };

  const handleJumpToTimestamp = (time: number) => {
    console.log('Jumping to timestamp:', time);
    if (videoPlayerRef.current) {
      videoPlayerRef.current.seekTo(time);
    } else {
      console.warn('Video player ref not available');
    }
  };

  // Trigger search when entity is clicked
  useEffect(() => {
    if (triggerSearch && query) {
      performSearch();
      setTriggerSearch(false);
    }
  }, [triggerSearch, query]);

  return (
    <div className={styles.enhancedSearchContainer}>
      <div className={styles.searchPanel}>
        <div className={styles.searchHeader}>
          <Link href="/" className={styles.backLink}>
            ← Back to Library
          </Link>
          <h1>Unified Data Lake Search</h1>
          <p className={styles.subtitle}>
            Search your complete knowledge base - 194 videos, transcripts, and book passages
          </p>
        </div>

        <div className={styles.searchBox}>
          <div className={styles.searchInputWrapper}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask a question or search for topics... (min 2 characters)"
              className={styles.searchInput}
              autoFocus
            />
            {loading && <span className={styles.loadingIndicator}>Searching...</span>}
            {query.length === 1 && <span className={styles.loadingIndicator}>Type one more character...</span>}
          </div>
          
          <div style={{ marginTop: '10px' }}>
            <button 
              onClick={performSearch}
              disabled={loading || query.length < 2}
              style={{
                padding: '10px 20px',
                backgroundColor: loading || query.length < 2 ? '#ccc' : '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: loading || query.length < 2 ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                fontWeight: '500',
                width: '100%'
              }}
            >
              {loading ? 'Searching...' : 'Search Data Lake'}
            </button>
          </div>
        </div>

        {results && (
          <div className={styles.resultsInfo}>
            <h2>Results for "{query}"</h2>
          </div>
        )}

        <div className={styles.resultsArea}>
          {results && (
            <>
              {/* Show book excerpts if available */}
              {results.dataLake.connections?.direct_connections?.some((conn: any) => 
                conn.top_connections?.some((tc: any) => tc.evidence && tc.evidence.length > 50)
              ) && (
                <div className={styles.resultCard} style={{ 
                  backgroundColor: '#f3e5f5',
                  border: '2px solid #7b1fa2',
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
                    conn.top_connections?.filter((tc: any) => {
                      // Only show excerpts that are relevant to the search query
                      if (!tc.evidence || tc.evidence.length <= 50) return false;
                      
                      // Check if the evidence mentions key entities from the search
                      const searchLower = query.toLowerCase();
                      const evidenceLower = tc.evidence.toLowerCase();
                      const targetLower = tc.target.toLowerCase();
                      const entityLower = conn.entity.toLowerCase();
                      
                      // For Just Kids queries, show Just Kids excerpts
                      if (searchLower.includes('just kids')) {
                        return tc.type === 'book_excerpt' && targetLower.includes('just kids');
                      }
                      
                      // For Patti Smith queries, show relevant excerpts
                      if (searchLower.includes('patti smith')) {
                        return entityLower.includes('patti smith') || evidenceLower.includes('patti smith');
                      }
                      
                      // For Jim Carroll queries, ONLY show excerpts that mention Jim Carroll
                      if (searchLower.includes('jim carroll') || searchLower.includes('carroll')) {
                        const hasCarroll = evidenceLower.includes('jim carroll') || 
                                         evidenceLower.includes('carroll') ||
                                         targetLower.includes('jim carroll') ||
                                         targetLower.includes('carroll');
                        return hasCarroll;
                      }
                      
                      // For Bob Neuwirth queries
                      if (searchLower.includes('neuwirth')) {
                        const hasNeuwirth = evidenceLower.includes('neuwirth') || 
                                          targetLower.includes('neuwirth');
                        return hasNeuwirth;
                      }
                      
                      // For queries about specific people, be very selective
                      // Only show excerpts that mention BOTH people in the relationship
                      if (searchLower.includes('relationship') || searchLower.includes('connection')) {
                        return false; // Don't show generic excerpts for relationship queries
                      }
                      
                      // Default: show book excerpts that are relevant
                      return tc.type === 'book_excerpt';
                    })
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
                    🎓 Local Data Lake Knowledge Graph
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

              {results.dataLake.connections?.direct_connections?.length > 0 && (
                <div className={styles.resultCard} style={{
                  backgroundColor: '#fff3e0',
                  border: '2px solid #f57c00',
                  padding: '20px'
                }}>
                  <h3 style={{ 
                    marginBottom: '15px',
                    color: '#f57c00',
                    fontSize: '1.3rem'
                  }}>🔗 Knowledge Connections</h3>
                  <div className={styles.entities}>
                    {results.dataLake.connections.direct_connections.map((conn: any, idx: number) => (
                      <div key={idx} style={{ marginBottom: '15px' }}>
                        <button
                          className={styles.entityChip}
                          onClick={() => handleEntityClick(conn.entity)}
                          type="button"
                          style={{
                            backgroundColor: '#fff',
                            border: '2px solid #f57c00',
                            padding: '8px 16px',
                            fontSize: '1.1rem',
                            fontWeight: 'bold',
                            marginBottom: '8px'
                          }}
                        >
                          {conn.entity} ({conn.connection_count} connections)
                        </button>
                        {conn.top_connections && conn.top_connections.length > 0 && (
                          <div style={{ 
                            marginLeft: '20px',
                            marginTop: '10px'
                          }}>
                            {conn.top_connections.slice(0, 3).map((tc: any, tcIdx: number) => (
                              <div key={tcIdx} style={{
                                backgroundColor: '#fff8f0',
                                border: '1px solid #ffcc80',
                                borderRadius: '6px',
                                padding: '10px',
                                marginBottom: '8px'
                              }}>
                                <div style={{ 
                                  fontSize: '0.95rem',
                                  color: '#e65100',
                                  fontWeight: '600',
                                  marginBottom: '5px'
                                }}>
                                  → {tc.target} ({tc.type})
                                </div>
                                {tc.evidence && (
                                  <div style={{
                                    fontSize: '0.85rem',
                                    color: '#424242',
                                    lineHeight: '1.5',
                                    fontStyle: 'italic',
                                    borderLeft: '3px solid #ffcc80',
                                    paddingLeft: '10px',
                                    marginTop: '5px'
                                  }}>
                                    "{tc.evidence}"
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Deep Search Results - Most Relevant! */}
              {results.deepSearch && results.deepSearch.totalResults > 0 && (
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
                  
                  {/* Video Transcript Matches */}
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
                            text: result.entity, // Use entity directly, it already has the description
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
                                highlights: video.timestamps, // Pass all timestamps as highlights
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
                  
                  {/* Book Excerpt Deep Matches */}
                  {results.deepSearch.results.bookExcerpts?.length > 0 && (
                    <div>
                      <h4 style={{ color: '#388e3c', marginBottom: '10px' }}>
                        📚 From Book Passages:
                      </h4>
                      {results.deepSearch.results.bookExcerpts.slice(0, 3).map((result: any, idx: number) => (
                        <div 
                          key={idx}
                          onClick={() => {
                            // Create an excerpt object for display
                            const excerptData = {
                              entity: result.entity || result.source.split(' → ')[0],
                              target: result.source.split(' → ')[1] || result.entity,
                              type: result.context || 'book_excerpt',
                              evidence: result.content,
                              source: result.source
                            };
                            handleExcerptSelect(excerptData);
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
                            e.currentTarget.style.backgroundColor = '#f3e5f5';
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
                            📖 {result.source}
                          </div>
                          <div style={{
                            fontSize: '0.9rem',
                            color: '#424242',
                            lineHeight: '1.5',
                            fontStyle: 'italic'
                          }}>
                            "{result.content}"
                          </div>
                          <div style={{
                            marginTop: '8px',
                            fontSize: '0.85rem',
                            color: '#7b1fa2',
                            fontWeight: 'bold'
                          }}>
                            Click to read full passage →
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {results.localDataLake && results.localDataLake.entities?.length > 0 && (
                <div className={styles.resultCard} style={{ backgroundColor: '#f0f8ff' }}>
                  <h3 style={{ marginBottom: '10px', color: '#1a5490' }}>Local Data Lake Matches</h3>
                  <p style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
                    Found in your video collection's data lake:
                  </p>
                  <div className={styles.entities}>
                    {results.localDataLake.entities.slice(0, 8).map((entity: any, idx: number) => (
                      <span key={idx} className={styles.entityChip} style={{ backgroundColor: '#e6f2ff' }}>
                        {entity.name} ({entity.type})
                      </span>
                    ))}
                  </div>
                  {results.localDataLake.mentions?.length > 0 && (
                    <div style={{ marginTop: '10px' }}>
                      <strong style={{ fontSize: '14px' }}>Mentioned in:</strong>
                      <ul style={{ marginTop: '5px', paddingLeft: '20px' }}>
                        {results.localDataLake.mentions.slice(0, 3).map((mention: any, idx: number) => (
                          <li key={idx} style={{ fontSize: '13px', color: '#555' }}>
                            {mention.title || mention.theme} ({mention.type.replace('_', ' ')})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {results.videos && results.videos.length > 0 && (
                <>
                  <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>Matching Videos ({results.videos.length})</h3>
                  {results.videos.map((video, idx) => {
                    const isSelected = selectedVideo?.folder === video.folder;
                    
                    // Get timestamps from deep search results for this video
                    const videoTimestamps = results.deepSearch?.results?.videoTranscripts
                      ?.filter((t: any) => t.videoFolder === video.folder)
                      ?.map((t: any) => ({
                        time: t.timestamp || 0,
                        text: t.entity // Use entity directly - it already has the formatted text
                      })) || [];
                    
                    return (
                      <div
                        key={idx}
                        className={`${styles.resultCard} ${isSelected ? styles.selected : ''}`}
                        onClick={() => handleVideoSelect({...video, highlights: videoTimestamps})}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className={styles.resultHeader}>
                          <h3 className={styles.resultTitle}>{video.title}</h3>
                          <span className={styles.relevanceScore}>
                            {video.relevance}% match
                          </span>
                        </div>
                        
                        <div className={styles.contexts}>
                          <div className={styles.context}>
                            <span className={styles.contextType}>{video.matchType}:</span>
                            <span className={styles.contextText}>{video.evidence}</span>
                          </div>
                        </div>

                        {videoTimestamps.length > 0 && (
                          <div className={styles.timestampInfo}>
                            <span className={styles.timestampLabel}>Found at:</span>
                            {videoTimestamps.slice(0, 3).map((ts: any, tsIdx: number) => (
                              <span key={tsIdx} className={styles.timestampBadge}>
                                {Math.floor(ts.time / 60)}:{(ts.time % 60).toString().padStart(2, '0')}
                              </span>
                            ))}
                            {videoTimestamps.length > 3 && (
                              <span className={styles.timestampBadge}>
                                +{videoTimestamps.length - 3} more
                              </span>
                            )}
                          </div>
                        )}

                        {(video.analysis || results.deepSearch?.results?.analyses) && (
                          <div style={{ 
                            marginTop: '10px', 
                            padding: '10px', 
                            backgroundColor: '#f5f5f5',
                            borderRadius: '6px',
                            fontSize: '0.9rem',
                            lineHeight: '1.5'
                          }}>
                            <strong style={{ color: '#666' }}>Analysis:</strong>
                            <div style={{ marginTop: '5px', color: '#333' }}>
                              {video.analysis || 
                               results.deepSearch?.results?.analyses
                                ?.filter((a: any) => a.videoFolder === video.folder)
                                ?.map((a: any) => a.summary)
                                ?.join(' ') || 
                               'Content includes relevant discussion on the search topic.'}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {results.dataLake.recommendations?.similar_artists?.length > 0 && (
                <div className={styles.resultCard}>
                  <h3 style={{ marginBottom: '10px' }}>Related Artists</h3>
                  <div className={styles.entities}>
                    {results.dataLake.recommendations.similar_artists.slice(0, 8).map((artist: any, idx: number) => (
                      <button
                        key={idx}
                        className={styles.entityChip}
                        onClick={() => handleEntityClick(artist.entity)}
                        type="button"
                      >
                        {artist.entity}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {!loading && !results && (
            <div className={styles.searchPrompt}>
              {query.length >= 2 ? (
                <p>Press "Search UnitedTribes API" to query</p>
              ) : (
                <>
                  <h3>Start searching to explore the collection</h3>
                  <p>Try natural language questions or search for specific topics</p>
                </>
              )}
              <div className={styles.exampleSearches}>
                <button 
                  onClick={() => {
                    setQuery('Who influenced Bob Dylan');
                  }} 
                  className={styles.exampleButton}
                >
                  Who influenced Bob Dylan
                </button>
                <button 
                  onClick={() => {
                    setQuery('Beatles recording techniques');
                  }} 
                  className={styles.exampleButton}
                >
                  Beatles recording techniques
                </button>
                <button 
                  onClick={() => {
                    setQuery('Jazz history');
                  }} 
                  className={styles.exampleButton}
                >
                  Jazz history
                </button>
                <button 
                  onClick={() => {
                    setQuery('Patti Smith');
                  }} 
                  className={styles.exampleButton}
                >
                  Patti Smith
                </button>
                <button 
                  onClick={() => {
                    setQuery('Charlie Parker');
                  }} 
                  className={styles.exampleButton}
                >
                  Charlie Parker
                </button>
              </div>
            </div>
          )}

          {!loading && results && results.videos?.length === 0 && (
            <div className={styles.noResults}>
              <p>No matching videos found</p>
              <p className={styles.noResultsHint}>
                The UnitedTribes API found information but no specific video matches
              </p>
            </div>
          )}
        </div>
      </div>

      {(selectedVideo || selectedExcerpt) && (
        <div className={styles.videoPanel}>
          <div className={styles.videoPanelHeader}>
            <h3>{selectedVideo ? selectedVideo.title : `📚 ${selectedExcerpt.entity}`}</h3>
            <button 
              className={styles.closeVideoButton}
              onClick={() => {
                setSelectedVideo(null);
                setSelectedExcerpt(null);
              }}
              type="button"
            >
              ✕
            </button>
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
                    <h4>Match Information</h4>
                    <p style={{ color: '#666', marginTop: '10px' }}>
                      Match Type: <strong>{selectedVideo.matchType}</strong>
                    </p>
                    <p style={{ color: '#666', marginTop: '5px' }}>
                      {selectedVideo.evidence}
                    </p>
                    {selectedVideo.timestamp && (
                      <p style={{ color: '#007bff', marginTop: '10px', fontWeight: 'bold' }}>
                        📍 Starting at relevant timestamp
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : selectedExcerpt ? (
              <div style={{ padding: '20px' }}>
                <div style={{
                  backgroundColor: '#f3e5f5',
                  border: '2px solid #7b1fa2',
                  borderRadius: '10px',
                  padding: '20px',
                  marginBottom: '20px'
                }}>
                  <h2 style={{ 
                    color: '#7b1fa2',
                    marginBottom: '15px',
                    fontSize: '1.5rem'
                  }}>
                    {selectedExcerpt.entity} → {selectedExcerpt.target}
                  </h2>
                  <div style={{
                    fontSize: '1.1rem',
                    color: '#6a1b9a',
                    marginBottom: '20px',
                    textTransform: 'capitalize'
                  }}>
                    Connection Type: {selectedExcerpt.type.replace(/_/g, ' ')}
                  </div>
                  
                  <div style={{
                    backgroundColor: 'white',
                    padding: '25px',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}>
                    <h3 style={{ 
                      color: '#424242',
                      marginBottom: '15px',
                      fontSize: '1.2rem'
                    }}>
                      📖 Book Excerpt
                    </h3>
                    <div style={{
                      fontSize: '1.1rem',
                      lineHeight: '1.8',
                      color: '#212529',
                      fontFamily: 'Georgia, serif',
                      whiteSpace: 'pre-wrap'
                    }}>
                      {selectedExcerpt.evidence}
                    </div>
                  </div>

                  {/* Show other connections from the same entity */}
                  {selectedExcerpt.fullConnection?.top_connections?.length > 1 && (
                    <div style={{ marginTop: '30px' }}>
                      <h4 style={{ color: '#7b1fa2', marginBottom: '15px' }}>
                        Other Connections
                      </h4>
                      {selectedExcerpt.fullConnection.top_connections
                        .filter((tc: any) => tc.evidence !== selectedExcerpt.evidence)
                        .slice(0, 3)
                        .map((tc: any, idx: number) => (
                          <div key={idx} style={{
                            backgroundColor: '#fce4ec',
                            padding: '12px',
                            borderRadius: '6px',
                            marginBottom: '10px',
                            cursor: 'pointer'
                          }}
                          onClick={() => handleExcerptSelect({
                            entity: selectedExcerpt.entity,
                            target: tc.target,
                            type: tc.type,
                            evidence: tc.evidence,
                            fullConnection: selectedExcerpt.fullConnection
                          })}
                          >
                            <div style={{ 
                              fontWeight: 'bold',
                              color: '#880e4f',
                              marginBottom: '5px'
                            }}>
                              → {tc.target}
                            </div>
                            <div style={{
                              fontSize: '0.9rem',
                              color: '#424242',
                              fontStyle: 'italic'
                            }}>
                              {tc.evidence.substring(0, 150)}...
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}