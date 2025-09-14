# Unified Media Platform

A comprehensive cross-media discovery platform that unifies content from books, audiobooks/podcasts, and YouTube videos into a single searchable interface with entity extraction and relationship mapping.

## 🎯 Vision

Create a platform where users can discover connections across different media types - finding how a person mentioned in Patti Smith's memoir appears in YouTube documentaries and Merle Haggard's autobiography, all with precise timestamps and contextual information.

## 🚀 Current Status (December 2024)

### ✅ Completed Features

#### 1. **Platform Integration (Port 3002)**
- Successfully unified three separate applications:
  - **United Tribes Fresh** (Port 3000): Patti Smith book reader & Merle Haggard audiobook
  - **YouTube Analysis Viewer** (Port 3001): 189 analyzed videos with transcripts
  - **Unified Platform** (Port 3002): Combined interface

#### 2. **Patti Smith: Just Kids**
- ✅ Full book reader with 304 pages
- ✅ Entity recognition and highlighting
- ✅ Interactive navigation
- ✅ Search functionality

#### 3. **Merle Haggard: My House of Memories**
- ✅ Audio-synchronized transcript (4.6 hours)
- ✅ Word-level highlighting with YouTube player
- ✅ 18 chapter navigation
- ✅ **124 entities extracted** from autobiography
- ✅ Full podcast analysis interface (via iframe integration)
- ✅ Interactive transcript with clickable entities

#### 4. **YouTube Video Library**
- ✅ 194 videos with full transcripts
- ✅ Search across all video content
- ✅ Individual video analysis pages
- ✅ Entity extraction from transcripts

#### 5. **Search Capabilities**
- ✅ **Enhanced Search** across all YouTube videos
- ✅ **Quoted phrase search** - exact matching with quotes (e.g., "Just Kids")
- ✅ **Fuzzy search** - finds related content without quotes
- ✅ Entity-based search with category filtering

#### 6. **API Infrastructure**
- ✅ Proxy routes to avoid CORS issues
- ✅ Video data API endpoints
- ✅ Podcast analysis endpoints
- ✅ Search API with advanced filtering

### 🔧 Technical Implementation

#### Architecture
```
Port 3002 (Unified Platform)
├── /patti-smith          - Just Kids book reader
├── /merle-haggard        - Audiobook player
├── /merle-haggard/analyze - Entity analysis (simplified)
├── /merle-haggard/full-analysis - Full 124-entity analysis (iframe)
├── /youtube-videos       - Video library browser
├── /youtube-video/[id]   - Individual video analysis
├── /search/enhanced      - Cross-video search
└── /api/*               - Proxy routes to ports 3000/3001
```

#### Key Files Modified/Created
- `app/page.tsx` - Unified home page with three media hubs
- `app/merle-haggard/analyze/page.tsx` - Merle Haggard analysis page
- `app/merle-haggard/full-analysis/page.tsx` - Full analysis via iframe
- `app/youtube-videos/page.tsx` - YouTube video browser
- `app/youtube-video/[videoname]/page.tsx` - Individual video viewer
- `app/search/enhanced/page.tsx` - Enhanced search interface
- `app/api/search/route.ts` - Search API with quote handling
- `app/api/podcast/[id]/route.ts` - Podcast data API
- `app/api/youtube-videos/route.ts` - Video list proxy
- `app/api/video/[videoname]/*/route.ts` - Video data proxies

### 🚧 In Progress

#### Data Lake Architecture
- Designed unified schema for all media types
- PostgreSQL + JSONB recommended for storage
- Full-text search with entity relationships
- Cross-media discovery algorithms

### 📊 Current Data Statistics

- **Patti Smith Book**: 304 pages, 79,435 words, ~60 entities
- **Merle Haggard**: 43,263 words, 124 entities, 4.6-hour audio
- **YouTube Videos**: 194 videos, ~582 entities
- **Total Entities**: ~766 across all media

### 🐛 Known Issues & Limitations

1. **Merle Haggard Full Integration**: Currently using iframe for full functionality
2. **Unified Data Lake**: Not yet implemented - each source queries separately
3. **Cross-Media Search**: Limited to YouTube videos only
4. **Entity Relationships**: No automatic cross-media entity linking yet
5. **Data Lake Rebuild**: "Rebuild Data Lake" button only affects YouTube data

### 🎯 Next Steps

#### Phase 1: Complete Native Integration (1-2 weeks)
- [ ] Migrate all ResultsDashboard components from port 3000
- [ ] Implement native podcast player in port 3002
- [ ] Create unified entity display components
- [ ] Build interactive transcript without iframe

#### Phase 2: Unified Data Lake (2-3 weeks)
- [ ] Set up PostgreSQL database
- [ ] Create unified entity schema
- [ ] Build data ingestion pipelines
- [ ] Implement cross-media entity matching

#### Phase 3: Advanced Features (3-4 weeks)
- [ ] Cross-media timeline views
- [ ] Entity relationship graphs
- [ ] AI-powered entity extraction for new content
- [ ] User-uploadable content support

#### Phase 4: Scale & Polish (4-6 weeks)
- [ ] Performance optimization
- [ ] Mobile responsive design
- [ ] User accounts and bookmarks
- [ ] Social sharing features

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Ports 3000, 3001, 3002 available

### Installation

1. **Clone and install Unified Platform (Port 3002)**
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/unified-media-platform
npm install
npm run dev
```

2. **Run United Tribes Fresh (Port 3000) - Required for Merle Haggard**
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/united-tribes-fresh/client
npm run dev
```

3. **Run YouTube Analysis Viewer (Port 3001) - Required for video data**
```bash
cd /Users/j.d.heilprin/youtube-transcript-analysis
npm run dev
```

### Access Points

- **Unified Platform**: http://localhost:3002
- **Patti Smith Reader**: http://localhost:3002/patti-smith
- **Merle Haggard Player**: http://localhost:3002/merle-haggard
- **Merle Analysis**: http://localhost:3002/merle-haggard/analyze
- **Full Analysis (124 entities)**: http://localhost:3002/merle-haggard/full-analysis
- **YouTube Videos** (194 videos): http://localhost:3002/youtube-videos
- **Enhanced Search**: http://localhost:3002/search/enhanced

## 🔍 Search Features

### Basic Search
- Type any term to search across content
- Results show context with highlighted matches

### Exact Phrase Search
- Use quotes for exact matches: `"Just Kids"`
- Finds only exact phrase occurrences

### Entity Search
- Search for people, places, music, organizations
- Filter by category (musician, place, music, etc.)

### Search Examples
```
jazz                    - Fuzzy search for jazz mentions
"John Coltrane"        - Exact match for John Coltrane
"Just Kids"            - Find exact book title references
Bakersfield            - Search for place mentions
```

## 🏗️ Technical Stack

- **Framework**: Next.js 15.1.3 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State**: React Hooks
- **Build**: Turbopack
- **API**: REST with proxy pattern
- **Search**: Custom implementation with TF-IDF scoring

## 📝 Development Notes

### Adding New Content

Currently requires manual integration:
1. Add content to source application (port 3000 or 3001)
2. Create proxy routes in port 3002
3. Build UI components for display

Future versions will support direct upload and automatic processing.

### API Endpoints

All APIs proxy to source applications:
- `/api/podcast/*` → Port 3000
- `/api/youtube-videos` → Port 3001
- `/api/video/*` → Port 3001
- `/api/search` → Port 3001 (will be unified)

### Search Implementation

Current search uses quotes for exact matching:
```javascript
// Fuzzy search (without quotes)
/api/search?q=just kids

// Exact phrase (with quotes)
/api/search?q="Just Kids"
```

## 🔮 Future Vision

### Content Ingestion
- Upload any book (PDF, EPUB, TXT)
- Add podcasts/audiobooks with automatic transcription
- Import YouTube videos or playlists
- Automatic entity extraction using AI

### Discovery Features
- Visual relationship graphs between entities
- Timeline views showing when entities appear
- Recommendation engine based on interests
- Cross-media playlists and collections

### User Features
- Personal libraries and collections
- Annotations and bookmarks
- Sharing and collaboration
- Export capabilities

## 🤝 Contributing

This is an active development project. Key areas needing work:
1. Component migration from port 3000
2. Database setup and schema design
3. Data ingestion pipelines
4. UI/UX improvements
5. Performance optimization

## 📄 License

MIT

## 🙏 Acknowledgments

- Original applications by J.D. Heilprin
- Patti Smith's "Just Kids"
- Merle Haggard's "My House of Memories"
- YouTube content creators
- Fresh Air NPR for Merle Haggard interview

---

**Version**: 1.0.0-beta  
**Last Updated**: December 2024  
**Status**: Beta - Core features working, full integration in progress  
**Ports Required**: 3000, 3001, 3002