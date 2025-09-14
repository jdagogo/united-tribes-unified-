'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Play, Book, Headphones, Zap, FileText } from 'lucide-react';

export default function MerleHaggardAnalyzePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);

  // Merle Haggard analysis ID
  const MERLE_HAGGARD_DEMO_ID = "e75f6415-5238-488d-9de5-5583c2d0a3d6";

  const loadAnalysis = async () => {
    setIsLoading(true);
    
    try {
      const response = await fetch(`/api/podcast/${MERLE_HAGGARD_DEMO_ID}`, {
        headers: {
          'Accept': 'application/json',
        },
      });
      
      const data = await response.json();
      setAnalysisData(data);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/merle-haggard">
            <button className="mb-4 px-4 py-2 text-gray-600 hover:text-gray-900 flex items-center gap-2 transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Back to Audiobook Player
            </button>
          </Link>

          {/* Quick Media Navigation */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <p className="text-sm text-amber-800 mb-3 text-center font-medium">
              🎵 Merle Haggard: My House of Memories - Cross-Media Discovery
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button className="px-4 py-2 bg-white border-blue-300 hover:bg-blue-50 rounded-md flex items-center gap-2 text-sm">
                <Play className="h-4 w-4" />
                Podcast Analysis (Current)
              </button>
              <Link href="/merle-haggard">
                <button className="px-4 py-2 bg-white border-green-300 hover:bg-green-50 rounded-md flex items-center gap-2 text-sm">
                  <Headphones className="h-4 w-4" />
                  Audiobook Player
                </button>
              </Link>
              <Link href="/merle-haggard/book">
                <button className="px-4 py-2 bg-white border-purple-300 hover:bg-purple-50 rounded-md flex items-center gap-2 text-sm">
                  <Book className="h-4 w-4" />
                  Book Reader
                </button>
              </Link>
            </div>
            <Link href="/merle-haggard/full-analysis">
              <button className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2">
                <span>🚀</span>
                View Full Analysis (124 Entities)
              </button>
            </Link>
          </div>

          <div className="text-center">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Media Discovery Analysis
            </h1>
            <p className="text-lg text-slate-600">
              Extract entities and cross-media connections from Merle Haggard's autobiography
            </p>
          </div>
        </div>

        {/* Load Analysis Button */}
        <div className="flex justify-center mb-8">
          <button
            onClick={loadAnalysis}
            disabled={isLoading}
            className="px-6 py-3 bg-green-50 border-green-200 hover:bg-green-100 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Zap className="h-5 w-5" />
            {isLoading ? 'Loading Analysis...' : 'Load Merle Haggard Analysis'}
          </button>
        </div>

        {/* Analysis Results */}
        {analysisData && (
          <div className="space-y-6">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-white rounded-lg shadow">
                <h3 className="text-sm font-semibold text-gray-600 mb-1">Total Entities</h3>
                <p className="text-2xl font-bold text-blue-600">
                  {analysisData.entityAnalysis?.length || 0}
                </p>
              </div>
              <div className="p-4 bg-white rounded-lg shadow">
                <h3 className="text-sm font-semibold text-gray-600 mb-1">People</h3>
                <p className="text-2xl font-bold text-green-600">
                  {analysisData.entityAnalysis?.filter((e: any) => 
                    ['person', 'musician', 'journalist'].includes(e.entity.category)
                  ).length || 0}
                </p>
              </div>
              <div className="p-4 bg-white rounded-lg shadow">
                <h3 className="text-sm font-semibold text-gray-600 mb-1">Places</h3>
                <p className="text-2xl font-bold text-purple-600">
                  {analysisData.entityAnalysis?.filter((e: any) => 
                    ['place', 'location'].includes(e.entity.category)
                  ).length || 0}
                </p>
              </div>
              <div className="p-4 bg-white rounded-lg shadow">
                <h3 className="text-sm font-semibold text-gray-600 mb-1">Music</h3>
                <p className="text-2xl font-bold text-orange-600">
                  {analysisData.entityAnalysis?.filter((e: any) => 
                    ['music', 'music festival'].includes(e.entity.category)
                  ).length || 0}
                </p>
              </div>
            </div>

            {/* Entity List */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Extracted Entities</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analysisData.entityAnalysis?.slice(0, 15).map((entityData: any, index: number) => (
                  <div key={index} className="p-4 border rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold">{entityData.entity.name}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${getCategoryColor(entityData.entity.category)}`}>
                        {entityData.entity.category}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {entityData.mentions?.length || 0} mentions
                    </p>
                    {entityData.entity.metadata?.description && (
                      <p className="text-xs text-gray-500 mt-2 line-clamp-2">
                        {entityData.entity.metadata.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline Preview */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Timeline Context</h2>
              <p className="text-gray-600 mb-4">
                Entity mentions throughout the audiobook create a rich timeline of Merle Haggard's life and career.
              </p>
              <div className="space-y-2">
                {analysisData.entityAnalysis?.slice(0, 5).map((entityData: any, index: number) => (
                  <div key={index} className="flex items-center gap-4 p-3 bg-gray-50 rounded">
                    <FileText className="h-5 w-5 text-gray-400" />
                    <div className="flex-1">
                      <span className="font-medium">{entityData.entity.name}</span>
                      <span className="text-gray-500 text-sm ml-2">
                        appears at {entityData.mentions?.[0]?.timestamp || '0:00'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    person: "bg-blue-100 text-blue-800",
    musician: "bg-blue-100 text-blue-800",
    journalist: "bg-blue-100 text-blue-800",
    place: "bg-green-100 text-green-800",
    location: "bg-green-100 text-green-800",
    music: "bg-purple-100 text-purple-800",
    "music festival": "bg-purple-100 text-purple-800",
    entertainment: "bg-purple-100 text-purple-800",
    technology: "bg-red-100 text-red-800",
    historical: "bg-yellow-100 text-yellow-800",
    organization: "bg-indigo-100 text-indigo-800",
    transportation: "bg-orange-100 text-orange-800",
  };
  return colors[category] || "bg-gray-100 text-gray-800";
}