import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Unified Media Platform
          </h1>
          <p className="text-xl text-gray-600">
            Your gateway to interactive books, audio experiences, and video analysis
          </p>
        </div>

        {/* Media Hub Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {/* Patti Smith Hub */}
          <Link href="/patti-smith" className="group" prefetch={false}>
            <div className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1 p-8 h-full">
              <div className="mb-6">
                <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Patti Smith: Just Kids
                </h2>
                <p className="text-gray-600 mb-4">
                  Interactive digital reader with entity recognition and cultural discovery
                </p>
              </div>
              <div className="space-y-2 text-sm text-gray-500">
                <div className="flex items-center">
                  <span className="mr-2">📖</span> 304 pages, 19 chapters
                </div>
                <div className="flex items-center">
                  <span className="mr-2">🔍</span> Smart entity highlighting
                </div>
                <div className="flex items-center">
                  <span className="mr-2">🎵</span> Multimedia integration
                </div>
              </div>
              <div className="mt-6 text-indigo-600 group-hover:text-indigo-700 font-medium">
                Read Now →
              </div>
            </div>
          </Link>

          {/* Merle Haggard Hub */}
          <div className="bg-white rounded-xl shadow-lg p-8 h-full">
            <div className="mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Merle Haggard: My House of Memories
              </h2>
              <p className="text-gray-600 mb-4">
                Audio-synchronized transcript with entity discovery
              </p>
            </div>
            <div className="space-y-2 text-sm text-gray-500">
              <div className="flex items-center">
                <span className="mr-2">🎧</span> 4.6-hour audiobook
              </div>
              <div className="flex items-center">
                <span className="mr-2">✨</span> Word-level sync
              </div>
              <div className="flex items-center">
                <span className="mr-2">🔍</span> Entity extraction
              </div>
            </div>
            <div className="mt-6 space-y-2">
              <Link href="/merle-haggard" className="block" prefetch={false}>
                <button className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                  Listen to Audiobook →
                </button>
              </Link>
              <Link href="/merle-haggard/analyze" className="block" prefetch={false}>
                <button className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                  Explore Entities →
                </button>
              </Link>
              <Link href="/merle-haggard/full-analysis" className="block" prefetch={false}>
                <button className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                  Full Analysis (124 Entities) →
                </button>
              </Link>
            </div>
          </div>

          {/* YouTube Analysis Hub */}
          <Link href="/youtube-videos" className="group" prefetch={false}>
            <div className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1 p-8 h-full">
              <div className="mb-6">
                <div className="w-16 h-16 bg-red-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  YouTube Video Analysis
                </h2>
                <p className="text-gray-600 mb-4">
                  Browse and analyze 194 videos with transcripts and insights
                </p>
              </div>
              <div className="space-y-2 text-sm text-gray-500">
                <div className="flex items-center">
                  <span className="mr-2">🎬</span> 194 videos
                </div>
                <div className="flex items-center">
                  <span className="mr-2">📝</span> Full transcripts
                </div>
                <div className="flex items-center">
                  <span className="mr-2">🤖</span> AI analysis
                </div>
              </div>
              <div className="mt-6 text-indigo-600 group-hover:text-indigo-700 font-medium">
                Browse Videos →
              </div>
            </div>
          </Link>
        </div>

        {/* Unified Features */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Unified Search */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-8 text-white">
            <h2 className="text-2xl font-bold mb-3">
              🔍 Unified Search
            </h2>
            <p className="mb-4 opacity-90">
              Search across all three platforms simultaneously
            </p>
            <Link 
              href="/search/enhanced" 
              className="inline-block bg-white text-indigo-600 px-6 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              prefetch={false}
            >
              Start Searching →
            </Link>
          </div>

          {/* Data Lake */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-lg p-8 text-white">
            <h2 className="text-2xl font-bold mb-3">
              🌊 Unified Data Lake
            </h2>
            <p className="mb-4 opacity-90">
              Explore connections and patterns across all media
            </p>
            <Link 
              href="/data-lake" 
              className="inline-block bg-white text-blue-600 px-6 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              prefetch={false}
            >
              Explore Data →
            </Link>
          </div>
        </div>

        {/* Features Section */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Platform Features
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="font-semibold mb-2">Smart Search</h3>
              <p className="text-sm text-gray-600">
                Search across all content with context-aware results
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="font-semibold mb-2">Real-Time Sync</h3>
              <p className="text-sm text-gray-600">
                Perfect synchronization between audio and text
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 className="font-semibold mb-2">Cultural Discovery</h3>
              <p className="text-sm text-gray-600">
                Explore connections between people, places, and ideas
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-gray-600">
          <p>Running on port 3002 | Independent from source projects</p>
          <p className="text-sm mt-2">
            United Tribes (3000) | YouTube Analysis (3001) | Unified Platform (3002)
          </p>
        </div>
      </div>
    </div>
  );
}