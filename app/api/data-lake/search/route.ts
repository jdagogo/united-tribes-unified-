import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

// Data Lake API configuration
const DATA_LAKE_API = 'https://166ws8jk15.execute-api.us-east-1.amazonaws.com/prod/v2/broker';
const VIDEOS_PATH = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/data/videos';

interface VideoMatch {
  folder: string;
  title: string;
  relevance: number;
  matchType: 'direct' | 'entity' | 'context';
  evidence: string;
  timestamp?: number;
  url?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, includeVideos = true } = body;

    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    console.log('🔍 Data Lake Query:', query);

    // Step 1: Query the External Data Lake API (your partners' API)
    let externalDataLakeData = null;
    try {
      const dataLakeResponse = await fetch(DATA_LAKE_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });

      if (dataLakeResponse.ok) {
        externalDataLakeData = await dataLakeResponse.json();
        console.log('✅ External Data Lake Response received');
      }
    } catch (error) {
      console.log('⚠️ External Data Lake unavailable, continuing with local search');
    }

    // Step 2: Query our local data lake (if it exists)
    let localDataLakeResults = null;
    try {
      // Check if we have a local data lake index file
      const dataLakePath = path.join(VIDEOS_PATH, '..', '..', 'data-lake', 'index.json');
      const localDataLake = await fs.readFile(dataLakePath, 'utf-8').catch(() => null);
      
      if (localDataLake) {
        const dataLakeIndex = JSON.parse(localDataLake);
        // Search through local data lake
        localDataLakeResults = searchLocalDataLake(dataLakeIndex, query);
        console.log('✅ Local Data Lake searched');
      }
    } catch (error) {
      console.log('ℹ️ Local data lake not available');
    }

    // Step 3: If videos requested, match entities to local video collection
    let matchedVideos: VideoMatch[] = [];
    
    if (includeVideos) {
      // Combine entities from both external and local data lakes
      const combinedData = {
        connections: externalDataLakeData?.connections || {},
        localResults: localDataLakeResults
      };
      matchedVideos = await matchVideosToEntities(combinedData, query);
      console.log(`📹 Found ${matchedVideos.length} matching videos`);
    }

    // Step 4: Perform deep local search using entities from API
    let deepSearchResults = null;
    if (externalDataLakeData?.connections?.direct_connections) {
      try {
        // DO NOT pass all entities - let the deep search determine what's relevant
        // The deep search will extract entities from the originalQuery itself
        
        // Perform deep search
        const deepSearchResponse = await fetch(`${request.nextUrl.origin}/api/data-lake/deep-search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entities: [], // Empty - let deep search extract from query
            originalQuery: query,
            bookExcerpts: externalDataLakeData.connections.direct_connections
              .flatMap((conn: any) => conn.top_connections || [])
          })
        });
        
        if (deepSearchResponse.ok) {
          deepSearchResults = await deepSearchResponse.json();
          console.log('🔎 Deep search found:', deepSearchResults.totalResults, 'results');
        }
      } catch (error) {
        console.log('Deep search error:', error);
      }
    }

    // Step 5: Combine and return results from all sources
    const response = {
      query,
      dataLake: {
        narrative: externalDataLakeData?.narrative || '',
        connections: externalDataLakeData?.connections || {},
        recommendations: externalDataLakeData?.recommendations || {},
        insights: externalDataLakeData?.insights || {},
      },
      localDataLake: localDataLakeResults,
      deepSearch: deepSearchResults,
      videos: matchedVideos,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error('Data Lake API Error:', error);
    return NextResponse.json(
      { error: 'Failed to query data lake', details: error.message },
      { status: 500 }
    );
  }
}

function searchLocalDataLake(dataLakeIndex: any, query: string) {
  const queryLower = query.toLowerCase();
  const results = {
    entities: [] as any[],
    connections: [] as any[],
    mentions: [] as any[]
  };

  // Search through videos in the local data lake
  if (dataLakeIndex.videos) {
    Object.entries(dataLakeIndex.videos).forEach(([videoId, videoData]: [string, any]) => {
      // Search in title
      if (videoData.title?.toLowerCase().includes(queryLower)) {
        results.mentions.push({
          video: videoId,
          title: videoData.title,
          type: 'title_match'
        });
      }

      // Search in entities
      if (videoData.entities) {
        videoData.entities.forEach((entity: any) => {
          if (entity.name?.toLowerCase().includes(queryLower)) {
            results.entities.push({
              name: entity.name,
              type: entity.type,
              video: videoId
            });
          }
        });
      }

      // Search in themes
      if (videoData.themes) {
        videoData.themes.forEach((theme: string) => {
          if (theme.toLowerCase().includes(queryLower)) {
            results.mentions.push({
              video: videoId,
              theme: theme,
              type: 'theme_match'
            });
          }
        });
      }
    });
  }

  return results;
}

async function matchVideosToEntities(
  dataLakeData: any,
  originalQuery: string
): Promise<VideoMatch[]> {
  const matches: VideoMatch[] = [];
  
  try {
    const folders = await fs.readdir(VIDEOS_PATH);
    
    // Extract entities from the data lake response
    const entities = new Set<string>();
    const importantEntities = new Set<string>();
    
    // Add main entities (these are most important)
    if (dataLakeData.connections?.direct_connections) {
      dataLakeData.connections.direct_connections.forEach((conn: any) => {
        const entity = conn.entity.toLowerCase();
        entities.add(entity);
        importantEntities.add(entity);
        // Add connected entities (less important)
        conn.top_connections?.forEach((tc: any) => {
          entities.add(tc.target.toLowerCase());
        });
      });
    }
    
    // Add specific query terms only if they're meaningful (not common words)
    const queryTerms = originalQuery.toLowerCase().split(/\s+/);
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'tell', 'me', 'all', 'what', 'who', 'where', 'when', 'why', 'how'];
    queryTerms.forEach(term => {
      if (term.length > 2 && !stopWords.includes(term)) {
        entities.add(term);
      }
    });
    
    console.log('🎯 Looking for entities:', Array.from(entities));
    
    // Check each video folder
    for (const folder of folders) {
      if (folder.startsWith('.')) continue;
      
      const folderPath = path.join(VIDEOS_PATH, folder);
      const stat = await fs.stat(folderPath);
      
      if (!stat.isDirectory()) continue;
      
      try {
        // Read metadata
        const metadataPath = path.join(folderPath, 'metadata.json');
        const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
        
        // Check for entity matches in title
        const titleLower = metadata.title?.toLowerCase() || folder.toLowerCase();
        let relevance = 0;
        let matchType: VideoMatch['matchType'] = 'context';
        let evidence = '';
        let bestTimestamp: number | undefined;
        
        // Direct query match
        if (titleLower.includes(originalQuery.toLowerCase())) {
          relevance = 100;
          matchType = 'direct';
          evidence = `Title contains "${originalQuery}"`;
        } else {
          // Entity matching - prioritize important entities
          for (const entity of importantEntities) {
            if (titleLower.includes(entity)) {
              relevance = Math.max(relevance, 85);
              matchType = 'entity';
              evidence = `Contains key entity: ${entity}`;
              break;
            }
          }
          // Check other entities if no important entity match
          if (relevance < 85) {
            for (const entity of entities) {
              if (!importantEntities.has(entity) && titleLower.includes(entity)) {
                relevance = Math.max(relevance, 70);
                matchType = 'entity';
                evidence = `Contains related entity: ${entity}`;
                break;
              }
            }
          }
        }
        
        // Search in transcript for relevant content
        try {
          const transcriptPath = path.join(folderPath, 'transcript.txt');
          const transcriptText = await fs.readFile(transcriptPath, 'utf-8').catch(() => null);
          
          if (transcriptText) {
            const transcriptLower = transcriptText.toLowerCase();
            
            // Check for direct query match in transcript
            if (transcriptLower.includes(originalQuery.toLowerCase())) {
              relevance = Math.max(relevance, 95);
              matchType = 'direct';
              
              // Find the position and extract context
              const index = transcriptLower.indexOf(originalQuery.toLowerCase());
              const contextStart = Math.max(0, index - 50);
              const contextEnd = Math.min(transcriptText.length, index + 100);
              const context = transcriptText.substring(contextStart, contextEnd).trim();
              
              evidence = `Transcript discusses: "${originalQuery}"`;
              // For now, we can't provide exact timestamps from .txt files
              // but we indicate the content exists
            } else {
              // Check for entity matches in transcript
              for (const entity of entities) {
                if (entity.length > 3 && transcriptLower.includes(entity)) {
                  const newRelevance = 75;
                  if (newRelevance > relevance) {
                    relevance = newRelevance;
                    matchType = 'entity';
                    
                    // Find context around the entity
                    const index = transcriptLower.indexOf(entity);
                    const contextStart = Math.max(0, index - 50);
                    const contextEnd = Math.min(transcriptText.length, index + 100);
                    const context = transcriptText.substring(contextStart, contextEnd).trim();
                    
                    evidence = `Transcript discusses: "${entity}"`;
                  }
                }
              }
            }
          }
        } catch (e) {
          // No transcript file
        }
        
        // Also check analysis for matches if relevance is still low
        if (relevance < 50) {
          try {
            // Check analysis
            const analysisPath = path.join(folderPath, 'analysis.md');
            const analysis = await fs.readFile(analysisPath, 'utf-8').catch(() => '');
            const analysisLower = analysis.toLowerCase();
            
            for (const entity of entities) {
              if (entity.length > 3 && analysisLower.includes(entity)) {
                relevance = Math.max(relevance, 60);
                matchType = 'context';
                evidence = `Analysis mentions: ${entity}`;
                break;
              }
            }
          } catch (e) {
            // No analysis file
          }
        }
        
        // Only include videos with meaningful relevance
        if (relevance >= 60) {
          matches.push({
            folder,
            title: metadata.title || folder,
            relevance,
            matchType,
            evidence,
            timestamp: bestTimestamp,
            metadata: {
              video_id: metadata.video_id || metadata.videoId,
              channel: metadata.channel,
              duration: metadata.duration
            }
          });
        }
      } catch (error: any) {
        console.log(`Error processing ${folder}:`, error.message);
      }
    }
    
    // Sort by relevance
    matches.sort((a, b) => b.relevance - a.relevance);
    
    // Return top 10 matches
    return matches.slice(0, 10);
  } catch (error) {
    console.error('Error matching videos:', error);
    return [];
  }
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export async function GET(request: NextRequest) {
  // Health check endpoint
  return NextResponse.json({
    status: 'ok',
    endpoint: DATA_LAKE_API,
    service: 'YouTube Analysis Data Lake Integration',
    timestamp: new Date().toISOString()
  });
}