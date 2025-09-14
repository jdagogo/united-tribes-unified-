'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import styles from './search.module.css';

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
}

export default function YouTubeSearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState<'all' | 'text' | 'entity'>('all');
  const [totalResults, setTotalResults] = useState(0);
  const [expandedTerms, setExpandedTerms] = useState<string[] | undefined>(undefined);

  // Perform search
  const performSearch = useCallback(async (searchQuery: string, type: string) => {
    // Only search if query is at least 2 characters
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setResults([]);
      setTotalResults(0);
      setExpandedTerms(undefined);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/youtube-search?q=${encodeURIComponent(searchQuery)}&type=${type}&limit=30`
      );
      
      if (!response.ok) {
        throw new Error('Search failed');
      }
      
      const data = await response.json();
      
      // Store expanded terms if any
      setExpandedTerms(data.expandedTerms);
      setResults(data.results || []);
      setTotalResults(data.totalCount || 0);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
      setTotalResults(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query, searchType);
  };

  const handleSearchTypeChange = (type: 'all' | 'text' | 'entity') => {
    setSearchType(type);
    if (query) {
      performSearch(query, type);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <h1>Enhanced Search</h1>
          <Link href="/youtube-videos" className={styles.backButton}>
            ← Back to Videos
          </Link>
        </div>
        <p className={styles.subtitle}>
          Search across all {totalResults > 0 ? totalResults : '189'} videos in the library
        </p>

        <form onSubmit={handleSearch} className={styles.searchForm}>
          <div className={styles.searchInputWrapper}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for topics, people, concepts..."
              className={styles.searchInput}
              minLength={2}
            />
            <button type="submit" className={styles.searchButton} disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>

          <div className={styles.searchOptions}>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                value="all"
                checked={searchType === 'all'}
                onChange={() => handleSearchTypeChange('all')}
              />
              <span>All Content</span>
            </label>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                value="text"
                checked={searchType === 'text'}
                onChange={() => handleSearchTypeChange('text')}
              />
              <span>Transcripts Only</span>
            </label>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                value="entity"
                checked={searchType === 'entity'}
                onChange={() => handleSearchTypeChange('entity')}
              />
              <span>People & Topics</span>
            </label>
          </div>
        </form>

        {expandedTerms && expandedTerms.length > 0 && (
          <div className={styles.expandedTerms}>
            <span>Also searching for: </span>
            {expandedTerms.map((term, idx) => (
              <span key={idx} className={styles.expandedTerm}>
                {term}
                {idx < expandedTerms.length - 1 && ', '}
              </span>
            ))}
          </div>
        )}
      </header>

      {loading && (
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Searching across all videos...</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className={styles.results}>
          <div className={styles.resultsHeader}>
            <h2>Found {results.length} relevant videos</h2>
          </div>
          
          <div className={styles.resultsList}>
            {results.map((result, index) => (
              <div key={`${result.video_id}-${index}`} className={styles.resultCard}>
                <div className={styles.resultHeader}>
                  <h3 className={styles.resultTitle}>
                    <Link href={`/youtube-video/${result.video_id}`}>
                      {result.title}
                    </Link>
                  </h3>
                  <span className={styles.relevanceScore}>
                    {Math.round(result.relevance * 100)}% match
                  </span>
                </div>

                {result.metadata?.channel && (
                  <p className={styles.resultChannel}>{result.metadata.channel}</p>
                )}

                <div className={styles.contexts}>
                  {result.contexts.slice(0, 3).map((context, idx) => (
                    <div key={idx} className={styles.contextItem}>
                      <span className={styles.contextType}>
                        {context.type === 'transcript' ? '📝' : context.type === 'analysis' ? '🔍' : '👤'}
                        {' '}{context.type}
                      </span>
                      <p className={styles.contextText}>
                        "...{context.text}..."
                      </p>
                      {context.timestamp && (
                        <span className={styles.timestamp}>
                          @ {Math.floor(context.timestamp / 60)}:{String(Math.floor(context.timestamp % 60)).padStart(2, '0')}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {result.entities && result.entities.length > 0 && (
                  <div className={styles.entities}>
                    <span className={styles.entitiesLabel}>Topics: </span>
                    {result.entities.slice(0, 5).map((entity, idx) => (
                      <span key={idx} className={styles.entity}>
                        {entity}
                      </span>
                    ))}
                  </div>
                )}

                <Link 
                  href={`/youtube-video/${result.video_id}`}
                  className={styles.viewButton}
                >
                  View Video Analysis →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && query && results.length === 0 && (
        <div className={styles.noResults}>
          <h3>No results found</h3>
          <p>Try different search terms or search modes</p>
        </div>
      )}

      {!loading && !query && (
        <div className={styles.instructions}>
          <h3>Search Tips</h3>
          <ul>
            <li><strong>All Content:</strong> Searches transcripts, AI analysis, and extracted topics</li>
            <li><strong>Transcripts Only:</strong> Searches the actual video transcripts</li>
            <li><strong>People & Topics:</strong> Searches for mentions of people, places, and concepts</li>
          </ul>
          <p>Enter at least 2 characters to start searching</p>
        </div>
      )}
    </div>
  );
}