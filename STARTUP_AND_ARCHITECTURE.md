# Unified Media Platform - Complete Startup and Architecture Guide

## Quick Start

### Single Application Startup (Standalone Mode)
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/unified-media-platform
npm install
npm run dev
```
Access at: **http://localhost:3002**

### Full System Startup (All Features)
For complete functionality, you need to run THREE separate applications:

#### 1. Unified Media Platform (Main Interface) - Port 3002
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/unified-media-platform
npm run dev
```

#### 2. YouTube Analysis Viewer (Video Data) - Port 3001  
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer
npm start
```

#### 3. United Tribes Fresh (Book/Podcast Data) - Port 3000
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/united-tribes-fresh
npm run dev
```

## Architecture Overview

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Port 3002 (Main Platform)                 │
│                   Unified Media Platform                     │
│                                                              │
│  ┌─────────────┬──────────────┬────────────────────────┐   │
│  │   Search    │   Data Lake  │     Media Viewers      │   │
│  │  Interfaces │   Search     │   (Books/Videos)       │   │
│  └─────────────┴──────────────┴────────────────────────┘   │
│                          │                                   │
│  ┌───────────────────────┴──────────────────────────────┐   │
│  │                   API Routes                          │   │
│  │  /api/search          - Search functionality         │   │
│  │  /api/unified-*       - UnitedTribes API attempts    │   │
│  │  /api/data-lake/*     - Local data lake             │   │
│  │  /api/video/*         - Video data proxies          │   │
│  │  /api/podcast/*       - Podcast data proxies        │   │
│  └───────────────────────────────────────────────────────┘   │
└─────────────────────────┬────────────────────────────────────┘
                          │
        ┌─────────────────┴──────────────────┐
        │                                      │
┌───────▼─────────┐              ┌────────────▼────────────┐
│   Port 3001     │              │      Port 3000          │
│ YouTube Analysis│              │  United Tribes Fresh    │
│     Viewer      │              │  (Books & Podcasts)     │
│                 │              │                         │
│ 194 Videos      │              │ - Patti Smith Book      │
│ Transcripts     │              │ - Merle Haggard Audio   │
│ Analysis        │              │ - Entity Analysis       │
└─────────────────┘              └─────────────────────────┘
```

### Data Flow

1. **User Request** → Port 3002 (Main UI)
2. **API Route** → Determines data source
3. **Proxy or Local** → Either queries local data lake OR proxies to 3000/3001
4. **Response** → Formatted and returned to UI
5. **Display** → Rendered in React components

## Directory Structure

```
unified-media-platform/
├── app/                          # Next.js App Router pages
│   ├── api/                      # API routes
│   │   ├── search/              # Search endpoints
│   │   ├── unified-data-lake/   # Data lake search
│   │   ├── video/               # Video data proxies
│   │   └── podcast/             # Podcast proxies
│   ├── search/                   # Search interfaces
│   │   └── enhanced/            # Enhanced search (works via proxy to 3001)
│   ├── unified-search/          # UnitedTribes API attempt
│   ├── data-lake-search/        # Local data lake search
│   ├── youtube-videos/          # Video browser
│   ├── patti-smith/             # Book reader
│   └── merle-haggard/           # Audiobook player
├── components/                   # React components
│   ├── EmbeddedVideoPlayer.tsx # Video player with timestamps
│   ├── CrossReferencePanel.tsx # Entity connections
│   └── [various others]
├── data/                        # Data files and parsers
│   ├── data-lake.json          # Indexed content (5.3MB)
│   └── [various parsers]
├── scripts/                     # Build and utility scripts
│   ├── build-data-lake.js     # Indexes all content
│   └── explore-data-lake.js   # Data exploration tool
├── public/                      # Static assets
└── styles/                      # CSS modules

```

## Available Endpoints and Pages

### Working Pages (Port 3002)
- `/` - Home page with three media hubs
- `/search/enhanced` - Enhanced search (proxies to 3001, generally works)
- `/youtube-videos` - Browse 194 videos
- `/youtube-video/[videoname]` - Individual video viewer
- `/patti-smith` - Just Kids book reader
- `/merle-haggard` - Audiobook player

### Broken/Limited Functionality Pages
- `/unified-search` - UnitedTribes API integration (broken)
- `/data-lake-search` - Local data lake search (partially broken)
- `/local-search` - Alternative search attempt

### API Endpoints
All at `http://localhost:3002/api/`:

#### Search APIs
- `GET /api/search` - Proxies to 3001 search
- `POST /api/unified-data-lake/search` - Local data lake search
- `GET /api/search/entities` - Entity search

#### Video APIs (Proxy to 3001)
- `GET /api/youtube-videos` - List all videos
- `GET /api/video/[videoname]` - Video metadata
- `GET /api/video/[videoname]/search-transcript` - Search in transcript

#### Podcast APIs (Proxy to 3000)
- `GET /api/podcast/[id]` - Podcast data

## Data Lake Details

### Current State
- **Location**: `/data/data-lake.json` (5.3MB)
- **Content**: 
  - 216 book passages (93 marked as "Just Kids")
  - 1,103 entity connections
  - Data from 194 videos
  - Search indices (partially functional)

### Building/Rebuilding Data Lake
```bash
cd /Users/j.d.heilprin/Desktop/my-claude/unified-media-platform
node scripts/build-data-lake.js
```

### Exploring Data Lake
```bash
node scripts/explore-data-lake.js
```

## Known Issues and Limitations

### Critical Problems
1. **Search Functionality**: Most search implementations don't work correctly
2. **Multi-word Search**: AND/OR logic problems cause incorrect results
3. **Data Quality**: Extracted passages are truncated fragments
4. **False Positives**: Returns results that don't actually contain search terms
5. **Missing Timestamps**: Video timestamps often missing or incorrect

### Specific Broken Searches
- "Bob Neuwirth" / "Bobby Neuwirth" - Returns nothing
- Multi-word phrases often fail
- Cross-media search doesn't work

### Architecture Issues
- Requires THREE separate applications running
- Complex proxy setup adds latency
- No unified data model
- Inconsistent API responses

## Environment Requirements

### Software
- Node.js 18+ 
- npm or yarn
- Git

### Ports Required
- 3000 - United Tribes Fresh
- 3001 - YouTube Analysis Viewer  
- 3002 - Unified Media Platform

### Memory/Storage
- ~500MB RAM per application
- ~10GB disk space for all video data
- ~5MB for data lake

## Deployment Notes

### Local Development Only
This system is NOT production-ready. Issues include:
- No authentication/authorization
- No rate limiting
- No error recovery
- Performance problems with large datasets
- Security vulnerabilities in proxy setup

### To Deploy (Not Recommended)
Would require:
1. Complete rewrite of search functionality
2. Proper database instead of JSON files
3. Authentication system
4. API rate limiting
5. Error handling
6. Performance optimization
7. Security audit

## Troubleshooting

### Common Issues

#### "Cannot connect to port 3001"
```bash
# Make sure YouTube Analysis Viewer is running
cd /Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer
npm start
```

#### "Search returns no results"
- Check if all three applications are running
- Verify data lake exists at `/data/data-lake.json`
- Try rebuilding data lake

#### "Video player not loading"
- Check browser console for errors
- Verify YouTube API access
- Check if video metadata exists

### Debug Commands

Check if services are running:
```bash
lsof -i :3000  # United Tribes Fresh
lsof -i :3001  # YouTube Analysis Viewer
lsof -i :3002  # Unified Media Platform
```

View logs:
```bash
# Check browser console for frontend errors
# Check terminal output for backend errors
```

## Development Workflow

### Making Changes
1. Edit files in `/app`, `/components`, or `/api`
2. Next.js hot-reloads automatically
3. Check browser for changes

### Adding New Features
1. Create new page in `/app`
2. Add API route if needed in `/app/api`
3. Create components in `/components`
4. Update this documentation

### Testing Search
Use these test queries:
- "just kids" - Should return book passages
- "bob dylan" - Should return video content
- "beatles" - Test multi-result handling
- "hotel chelsea" - Test multi-word search

## Repository Information

### GitHub Repository
```bash
https://github.com/jdagogo/united-tribes-unified-.git
```

### Cloning
```bash
git clone https://github.com/jdagogo/united-tribes-unified-.git
cd united-tribes-unified-
npm install
```

### Pushing Changes
```bash
git add .
git commit -m "Your commit message"
git push origin main
```

## Final Notes

This project represents a significant attempt at creating a unified media search platform. While the core infrastructure exists, the search functionality has fundamental issues that prevent it from working as intended. The codebase serves as a learning experience and proof-of-concept rather than a production-ready system.

For detailed information about the challenges and failures, see `PROJECT_CHALLENGES.md`.

---

**Last Updated**: December 2024
**Version**: 0.1.0 (Pre-Alpha)
**Status**: Experimental/Broken