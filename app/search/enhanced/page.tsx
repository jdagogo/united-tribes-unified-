'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import EmbeddedVideoPlayer, { VideoPlayerHandle } from '@/components/EmbeddedVideoPlayer';
import CrossReferencePanel from '@/components/CrossReferencePanel';
import styles from './page.module.css';

interface SearchResult {
  video_id: string;
  title: string;
  relevance: number;
  contexts: Array<{
    text: string;
    type: 'analysis' | 'transcript' | 'entity';
    position?: number;
    timestamp?: number;
  }>;
  entities: string[];
  metadata: {
    duration?: string;
    channel?: string;
    youtube_url?: string;
    video_id?: string;
  };
  timestamps?: Array<{
    time: number;
    text: string;
    type: string;
  }>;
}

export default function EnhancedSearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState<'all' | 'text' | 'entity'>('all');
  const [totalResults, setTotalResults] = useState(0);
  const [selectedVideo, setSelectedVideo] = useState<SearchResult | null>(null);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  const [expandedTerms, setExpandedTerms] = useState<string[] | undefined>(undefined);
  const [rebuildingDataLake, setRebuildingDataLake] = useState(false);
  const [dataLakeStatus, setDataLakeStatus] = useState<string>('');
  const videoPlayerRef = useRef<VideoPlayerHandle>(null);
  const router = useRouter();

  // Debounced search function with enhanced timestamp extraction
  const performSearch = useCallback(async (searchQuery: string, type: string) => {
    // Only search if query is at least 2 characters
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setResults([]);
      setTotalResults(0);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&type=${type}&limit=30`
      );
      const data = await response.json();
      
      // Store expanded terms if any
      setExpandedTerms(data.expandedTerms);
      
      // Process results to extract real timestamps
      const processedResults = await Promise.all(
        (data.results || []).map(async (result: SearchResult) => {
          // Use direct transcript search for accurate timestamps
          // This works for all search types - entity, text, or all
          try {
            // Pass expanded terms if available (but not for transcript search of full names)
            const searchParams = new URLSearchParams({
              q: searchQuery,
              ...(data.expandedTerms && type !== 'text' && { expanded: data.expandedTerms.join(',') })
            });
            const searchResponse = await fetch(
              `/api/video/${result.video_id}/search-transcript?${searchParams}`
            );
            
            if (searchResponse.ok) {
              const searchData = await searchResponse.json();
              
              if (searchData.matches && searchData.matches.length > 0) {
                console.log(`Direct search found ${searchData.matches.length} matches in ${result.video_id}`);
                
                // Update timestamps with actual matches
                result.timestamps = searchData.matches.map((match: any) => ({
                  time: match.time,
                  text: match.text,
                  type: 'transcript'
                }));
                
                // Update contexts with real timestamps
                if (result.contexts) {
                  result.contexts.forEach((context, idx) => {
                    // For entity contexts, also search transcripts
                    if (context.type === 'entity' || context.type === 'analysis') {
                      // Use the first transcript match for entity/analysis contexts
                      if (searchData.matches.length > 0) {
                        context.timestamp = searchData.matches[0].time;
                        console.log(`Set entity/analysis context to first transcript match: ${searchData.matches[0].time}s`);
                      }
                    } else if (context.type === 'transcript' && idx < searchData.matches.length) {
                      context.timestamp = searchData.matches[idx].time;
                      console.log(`Set transcript context ${idx} timestamp to ${searchData.matches[idx].time}s`);
                    }
                  });
                }
              }
            }
          } catch (error) {
            console.error('Direct transcript search failed:', error);
          }
          
          // Fallback: Try to load transcript segments
          if (!result.timestamps || result.timestamps.length === 0) {
            try {
              const transcriptResponse = await fetch(`/api/video/${result.video_id}/transcript`);
              if (transcriptResponse.ok) {
                const transcriptData = await transcriptResponse.json();
                const searchTermLower = searchQuery.toLowerCase();
                const searchWords = searchTermLower.split(/\s+/);
              
              // Find actual occurrences in transcript with timestamps
              const actualTimestamps: Array<{time: number; text: string; type: string}> = [];
              
              if (transcriptData.segments) {
                transcriptData.segments.forEach((segment: any) => {
                  if (segment.text) {
                    const segmentLower = segment.text.toLowerCase();
                    // Check for full phrase or individual words
                    const hasMatch = segmentLower.includes(searchTermLower) || 
                      searchWords.every(word => segmentLower.includes(word));
                    
                    if (hasMatch) {
                      console.log(`Found match in segment at ${segment.start}s: "${segment.text.substring(0, 50)}..."`);
                      actualTimestamps.push({
                        time: segment.start || 0,
                        text: segment.text.substring(0, 100),
                        type: 'transcript'
                      });
                    }
                  }
                });
              }
              
              // Only keep first 5 most relevant timestamps
              result.timestamps = actualTimestamps.slice(0, 5);
              
                // Also update contexts with proper timestamps if they don't already have them
                if (result.contexts && actualTimestamps.length > 0) {
                  result.contexts.forEach((context, idx) => {
                    if (context.type === 'transcript' && !context.timestamp && idx < actualTimestamps.length) {
                      context.timestamp = actualTimestamps[idx].time;
                      console.log(`Fallback: Assigned timestamp ${actualTimestamps[idx].time}s to context ${idx}`);
                    }
                  });
                }
              }
            } catch (error) {
              console.log('Could not load transcript for', result.video_id);
            }
          }
          
          return result;
        })
      );
      
      setResults(processedResults);
      setTotalResults(data.totalResults || 0);
      
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    // Only search if query has at least 2 characters
    if (query.length >= 2) {
      // Set new timeout for debounced search
      const timeout = setTimeout(() => {
        performSearch(query, searchType);
      }, 500);
      
      setSearchTimeout(timeout);
      
      // Cleanup
      return () => {
        if (timeout) {
          clearTimeout(timeout);
        }
      };
    } else if (query.length === 0) {
      // Clear results when query is empty
      setResults([]);
      setTotalResults(0);
      setSelectedVideo(null);
    }
  }, [query, searchType, performSearch]);

  const handleVideoSelect = (result: SearchResult) => {
    // Get the first real timestamp from the result
    const firstTimestamp = result.timestamps && result.timestamps.length > 0 
      ? result.timestamps[0].time 
      : 0;
    
    setSelectedVideo({
      ...result,
      // Store the calculated start time
      metadata: {
        ...result.metadata,
        startTime: firstTimestamp
      }
    } as any);
  };

  const handleFullView = (videoId: string) => {
    router.push(`/video/${videoId}`);
  };

  const handleEntityClick = (entity: string) => {
    setQuery(entity);
    setSearchType('entity');
  };

  const handleJumpToTimestamp = (time: number) => {
    console.log('Jumping to timestamp:', time);
    if (videoPlayerRef.current) {
      videoPlayerRef.current.seekTo(time);
    } else {
      console.warn('Video player ref not available');
    }
  };

  const handleRebuildDataLake = async () => {
    if (rebuildingDataLake) return;
    
    const confirmed = window.confirm(
      'Rebuild the data lake? This will re-index ALL content including:\n' +
      '• Video metadata\n' +
      '• Transcripts\n' +
      '• Analysis documents\n\n' +
      'This process may take a few minutes depending on the number of videos.'
    );
    
    if (!confirmed) return;
    
    setRebuildingDataLake(true);
    setDataLakeStatus('Starting rebuild...');
    
    try {
      const response = await fetch('/api/rebuild-data-lake', {
        method: 'POST'
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setDataLakeStatus(
          `✅ Index rebuilt successfully! ${data.stats?.totalVideos || 0} videos indexed.`
        );
        
        // Clear status after 5 seconds
        setTimeout(() => setDataLakeStatus(''), 5000);
        
        // Refresh search if there was an active query
        if (query) {
          performSearch(query, searchType);
        }
      } else {
        setDataLakeStatus(`❌ Rebuild failed: ${data.error || 'Unknown error'}`);
        setTimeout(() => setDataLakeStatus(''), 5000);
      }
    } catch (error) {
      console.error('Failed to rebuild data lake:', error);
      setDataLakeStatus('❌ Failed to rebuild index');
      setTimeout(() => setDataLakeStatus(''), 5000);
    } finally {
      setRebuildingDataLake(false);
    }
  };

  return (
    <div className={styles.enhancedSearchContainer}>
      <div className={styles.searchPanel}>
        <div className={styles.searchHeader}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link href="/" className={styles.backLink}>
              ← Back to Library
            </Link>
            <button
              onClick={handleRebuildDataLake}
              disabled={rebuildingDataLake}
              className={styles.rebuildButton}
              title="Rebuild data lake with all current videos (metadata, transcripts, and analysis)"
              style={{
                padding: '10px 21px',
                backgroundColor: rebuildingDataLake ? '#ccc' : '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: rebuildingDataLake ? 'not-allowed' : 'pointer',
                fontSize: '18px',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}
            >
              {rebuildingDataLake ? (
                <>⏳ Rebuilding...</>
              ) : (
                <>🔄 Rebuild Data Lake</>
              )}
            </button>
          </div>
          <h1>Enhanced Video Search</h1>
          <p className={styles.subtitle}>
            Search to find exact moments in videos
          </p>
          {dataLakeStatus && (
            <div style={{
              padding: '10px',
              marginTop: '10px',
              backgroundColor: dataLakeStatus.includes('✅') ? '#d4edda' : 
                             dataLakeStatus.includes('❌') ? '#f8d7da' : '#fff3cd',
              color: dataLakeStatus.includes('✅') ? '#155724' : 
                     dataLakeStatus.includes('❌') ? '#721c24' : '#856404',
              borderRadius: '4px',
              fontSize: '14px'
            }}>
              {dataLakeStatus}
            </div>
          )}
        </div>

        <div className={styles.searchBox}>
          <div className={styles.searchInputWrapper}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for people, topics, quotes... (min 2 characters)"
              className={styles.searchInput}
              autoFocus
            />
            {loading && <span className={styles.loadingIndicator}>Searching...</span>}
            {query.length === 1 && <span className={styles.loadingIndicator}>Type one more character...</span>}
          </div>

          <div className={styles.searchFilters}>
            <button
              className={`${styles.filterButton} ${searchType === 'all' ? styles.active : ''}`}
              onClick={() => setSearchType('all')}
            >
              All
            </button>
            <button
              className={`${styles.filterButton} ${searchType === 'text' ? styles.active : ''}`}
              onClick={() => setSearchType('text')}
            >
              Transcripts
            </button>
            <button
              className={`${styles.filterButton} ${searchType === 'entity' ? styles.active : ''}`}
              onClick={() => setSearchType('entity')}
            >
              Entities (People, Places, Works)
            </button>
          </div>
        </div>

        {query && (
          <div className={styles.resultsInfo}>
            <h2>
              {loading ? 'Searching...' : `${totalResults} results for "${query}"`}
            </h2>
            {expandedTerms && expandedTerms.length > 1 && searchType !== 'text' && (
              <p className={styles.aliasInfo}>
                Also searching for: <strong>{expandedTerms.filter(t => t.toLowerCase() !== query.toLowerCase()).join(', ')}</strong>
              </p>
            )}
          </div>
        )}

        <div className={styles.resultsArea}>
          {query && results.length > 0 && (
            <CrossReferencePanel 
              searchTerm={query}
              onEntityClick={(entity) => {
                setQuery(entity);
                setSearchType('entity');
              }}
              onVideoClick={(videoId) => {
                const video = results.find(r => r.video_id === videoId);
                if (video) {
                  handleVideoSelect(video);
                }
              }}
            />
          )}
          
          {results.map((result) => {
            const isSelected = selectedVideo?.video_id === result.video_id;
            
            return (
              <div 
                key={result.video_id} 
                className={`${styles.resultCard} ${isSelected ? styles.selected : ''}`}
                onClick={() => handleVideoSelect(result)}
              >
                <div className={styles.resultHeader}>
                  <h3 className={styles.resultTitle}>{result.title}</h3>
                  <span className={styles.relevanceScore}>
                    {Math.round(result.relevance)}% match
                  </span>
                </div>

                {result.metadata?.duration && (
                  <div className={styles.resultMeta}>
                    <span className={styles.duration}>{result.metadata.duration}</span>
                    {result.metadata.channel && (
                      <span className={styles.channel}>{result.metadata.channel}</span>
                    )}
                  </div>
                )}

                <div className={styles.contexts}>
                  {result.contexts.slice(0, 2).map((context, idx) => (
                    <div key={idx} className={styles.context}>
                      <span className={styles.contextType}>{context.type}:</span>
                      <span 
                        className={styles.contextText}
                        dangerouslySetInnerHTML={{ __html: context.text }}
                      />
                    </div>
                  ))}
                </div>

                {result.timestamps && result.timestamps.length > 0 && (
                  <div className={styles.timestampInfo}>
                    <span className={styles.timestampLabel}>Found at:</span>
                    {result.timestamps.slice(0, 3).map((ts, idx) => (
                      <span key={idx} className={styles.timestampBadge}>
                        {Math.floor(ts.time / 60)}:{(ts.time % 60).toString().padStart(2, '0')}
                      </span>
                    ))}
                  </div>
                )}

                {result.entities.length > 0 && (
                  <div className={styles.entities}>
                    <span className={styles.entitiesLabel}>Related:</span>
                    {result.entities.slice(0, 5).map((entity, idx) => (
                      <button
                        key={idx}
                        className={styles.entityChip}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEntityClick(entity);
                        }}
                        type="button"
                      >
                        {entity}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {!loading && query && results.length === 0 && (
            <div className={styles.noResults}>
              <p>No results found for "{query}"</p>
              <p className={styles.noResultsHint}>
                Try searching for people, topics, or places from the videos
              </p>
            </div>
          )}

          {!query && (
            <div className={styles.searchPrompt}>
              <h3>Start searching to find specific moments</h3>
              <p>The video player will appear when you select a result</p>
              <div className={styles.exampleSearches}>
                <button onClick={() => setQuery('Beatles')} className={styles.exampleButton}>
                  Beatles
                </button>
                <button onClick={() => setQuery('Bob Dylan')} className={styles.exampleButton}>
                  Bob Dylan
                </button>
                <button onClick={() => setQuery('recording studio')} className={styles.exampleButton}>
                  Recording Studio
                </button>
                <button onClick={() => setQuery('guitar')} className={styles.exampleButton}>
                  Guitar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedVideo && (
        <div className={styles.videoPanel}>
          <div className={styles.videoPanelHeader}>
            <h3>{selectedVideo.title}</h3>
            <button 
              className={styles.closeVideoButton}
              onClick={() => setSelectedVideo(null)}
              type="button"
            >
              ✕
            </button>
          </div>
          
          <div className={styles.videoPanelContent}>
            <EmbeddedVideoPlayer
              ref={videoPlayerRef}
              videoId={selectedVideo.metadata?.video_id || selectedVideo.video_id}
              title={selectedVideo.title}
              startTime={(selectedVideo.metadata as any)?.startTime || 0}
              highlights={selectedVideo.timestamps || []}
              onFullView={() => handleFullView(selectedVideo.video_id)}
            />
            
            <div className={styles.videoInfo}>
              <h4>Search matches in this video:</h4>
              {selectedVideo.contexts.map((context, idx) => {
                // For transcript contexts, try to find matching timestamp
                let contextTimestamp = context.timestamp || 0;
                
                if (context.type === 'transcript') {
                  // First try to use the timestamp directly from context
                  if (!contextTimestamp && selectedVideo.timestamps && selectedVideo.timestamps.length > 0) {
                    // Try to match context text to timestamp text
                    const contextTextLower = context.text.toLowerCase().replace(/<[^>]*>/g, ''); // Remove HTML tags
                    
                    // Find best matching timestamp
                    const matchingTimestamp = selectedVideo.timestamps.find(ts => {
                      const tsTextLower = ts.text.toLowerCase();
                      // Check if context contains timestamp text or vice versa
                      return contextTextLower.includes(tsTextLower.substring(0, 40)) ||
                             tsTextLower.includes(contextTextLower.substring(0, 40));
                    });
                    
                    if (matchingTimestamp) {
                      contextTimestamp = matchingTimestamp.time;
                    } else if (idx < selectedVideo.timestamps.length) {
                      // Fallback to index-based matching
                      contextTimestamp = selectedVideo.timestamps[idx].time;
                    }
                  }
                }
                
                const isClickable = contextTimestamp > 0 || (context.type === 'transcript' && selectedVideo.timestamps && selectedVideo.timestamps.length > 0);
                
                return (
                  <div 
                    key={idx} 
                    className={styles.matchContext}
                    onClick={() => {
                      console.log('Match clicked:', {
                        contextType: context.type,
                        contextTimestamp,
                        contextPosition: context.position,
                        hasTimestamps: !!selectedVideo.timestamps,
                        timestampCount: selectedVideo.timestamps?.length || 0
                      });
                      if (contextTimestamp > 0) {
                        handleJumpToTimestamp(contextTimestamp);
                      } else if (selectedVideo.timestamps && selectedVideo.timestamps[0]) {
                        // If no specific timestamp, jump to first occurrence
                        console.log('No context timestamp, using first occurrence:', selectedVideo.timestamps[0].time);
                        handleJumpToTimestamp(selectedVideo.timestamps[0].time);
                      } else {
                        console.warn('No timestamp available for this match');
                      }
                    }}
                    style={{ cursor: isClickable ? 'pointer' : 'default' }}
                    title={isClickable ? 'Click to jump to this section' : ''}
                  >
                    <span className={styles.matchType}>
                      {context.type === 'analysis' ? '📝' : context.type === 'transcript' ? '🎤' : '👤'} 
                      {' '}{context.type}
                      {contextTimestamp > 0 && ` @ ${Math.floor(contextTimestamp / 60)}:${(contextTimestamp % 60).toString().padStart(2, '0')}`}:
                    </span>
                    <div 
                      className={styles.matchText}
                      dangerouslySetInnerHTML={{ __html: context.text }}
                    />
                  </div>
                );
              })}
              
              {selectedVideo.timestamps && selectedVideo.timestamps.length > 0 && (
                <div className={styles.timestampList}>
                  <h4>Jump to occurrences:</h4>
                  {selectedVideo.timestamps.map((ts, idx) => (
                    <div 
                      key={idx} 
                      className={styles.timestampItem}
                      onClick={() => handleJumpToTimestamp(ts.time)}
                      style={{ cursor: 'pointer' }}
                    >
                      <span className={styles.timestampTime}>
                        {Math.floor(ts.time / 60)}:{(ts.time % 60).toString().padStart(2, '0')}
                      </span>
                      <span className={styles.timestampText}>
                        {ts.text}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}