'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Database, Users, MapPin, Music, ArrowLeft } from 'lucide-react';

interface Entity {
  id: string;
  name: string;
  type: string;
  category: string;
  media_count: number;
  sources: string[];
  appearances?: any[];
}

export default function DataLakePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<Entity[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load initial statistics
  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      const response = await fetch('/api/data-lake/search?q=*&limit=0');
      if (response.ok) {
        const data = await response.json();
        setStatistics(data.statistics);
      }
    } catch (err) {
      console.error('Failed to load statistics:', err);
    }
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/data-lake/search?q=${encodeURIComponent(searchTerm)}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Search failed');
      }
      
      const data = await response.json();
      setResults(data.results || []);
      setStatistics(data.statistics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getSourceBadgeColor = (source: string) => {
    const colors: Record<string, string> = {
      'patti_smith_book': 'bg-purple-100 text-purple-800',
      'merle_haggard_podcast': 'bg-green-100 text-green-800',
      'youtube_video': 'bg-red-100 text-red-800'
    };
    return colors[source] || 'bg-gray-100 text-gray-800';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'person': return <Users className="h-4 w-4" />;
      case 'place': return <MapPin className="h-4 w-4" />;
      case 'work': return <Music className="h-4 w-4" />;
      default: return <Database className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/">
            <button className="mb-4 px-4 py-2 text-gray-600 hover:text-gray-900 flex items-center gap-2 transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </button>
          </Link>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Unified Data Lake
          </h1>
          <p className="text-lg text-gray-600">
            Search across all media sources: Patti Smith book, Merle Haggard podcast, and YouTube videos
          </p>
        </div>

        {/* Statistics */}
        {statistics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-2xl font-bold text-blue-600">
                {statistics.total_entities || 0}
              </div>
              <div className="text-sm text-gray-600">Total Entities</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-2xl font-bold text-green-600">
                {statistics.total_media || 0}
              </div>
              <div className="text-sm text-gray-600">Media Sources</div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="text-2xl font-bold text-purple-600">
                {statistics.cross_media_entities || 0}
              </div>
              <div className="text-sm text-gray-600">Cross-Media Entities</div>
            </div>
          </div>
        )}

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder='Search for entities (e.g., "Bob Dylan", "Hotel Chelsea", "music")...'
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isLoading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 flex items-center gap-2"
            >
              <Search className="h-5 w-5" />
              {isLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
          
          <div className="mt-4 text-sm text-gray-500">
            💡 Tip: Use quotes for exact phrases like "Just Kids" or "Hotel Chelsea"
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-8">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Search Results */}
        {results.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Found {results.length} Results
            </h2>
            
            {results.map((entity) => (
              <div key={entity.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 rounded-lg">
                      {getTypeIcon(entity.type)}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        {entity.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {entity.type} • {entity.category}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    {Array.isArray(entity.sources) && entity.sources.map((source) => (
                      <span
                        key={source}
                        className={`px-3 py-1 text-xs rounded-full ${getSourceBadgeColor(source)}`}
                      >
                        {source.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>
                </div>
                
                {entity.appearances && entity.appearances.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Appears in:
                    </p>
                    <div className="space-y-2">
                      {entity.appearances.slice(0, 3).map((appearance: any, idx: number) => (
                        <div key={idx} className="text-sm text-gray-600">
                          • <span className="font-medium">{appearance.title}</span>
                          {appearance.author && ` by ${appearance.author}`}
                          {appearance.mention_count > 1 && ` (${appearance.mention_count} mentions)`}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && results.length === 0 && searchTerm && (
          <div className="text-center py-12">
            <Database className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No results found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search terms or remove filters
            </p>
          </div>
        )}

        {/* Initial State */}
        {!searchTerm && results.length === 0 && (
          <div className="text-center py-12">
            <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Start Searching
            </h3>
            <p className="text-gray-600">
              Enter a search term to explore entities across all media sources
            </p>
          </div>
        )}
      </div>
    </div>
  );
}