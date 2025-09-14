import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q')?.toLowerCase() || '';
  const mode = searchParams.get('mode') || 'entity';

  if (!query) {
    return NextResponse.json({ results: [], stats: [] });
  }

  try {
    // Load data lake files
    const dataLakePath = path.join('/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer', 'data-lake');
    
    // Load canonical entities (object format)
    const canonicalPath = path.join(dataLakePath, 'entities', 'canonical_entities.json');
    const canonicalEntitiesObj = JSON.parse(await fs.readFile(canonicalPath, 'utf-8'));
    
    // Convert to array format for easier searching
    const canonicalEntities = Object.entries(canonicalEntitiesObj).map(([name, data]: [string, any]) => ({
      name,
      category: data.category || 'Unknown',
      videos: data.videos || [],
      videoCount: data.video_count || 0
    }));
    
    // Load entity-video map
    const entityVideoPath = path.join(dataLakePath, 'relationships', 'entity_video_map.json');
    const entityVideoMap = JSON.parse(await fs.readFile(entityVideoPath, 'utf-8'));
    
    // Load entity aliases (optional)
    let entityAliases: Record<string, string> = {};
    try {
      const aliasPath = path.join(dataLakePath, 'entities', 'entity_aliases.json');
      entityAliases = JSON.parse(await fs.readFile(aliasPath, 'utf-8'));
    } catch (e) {
      // Aliases file may not exist
    }
    
    const results: any[] = [];
    const stats: any[] = [];
    
    if (mode === 'entity') {
      // Entity search mode
      // First check if query matches any alias
      let canonicalQuery = query;
      for (const [alias, canonical] of Object.entries(entityAliases)) {
        if (alias.toLowerCase() === query) {
          canonicalQuery = canonical.toLowerCase();
          break;
        }
      }
      
      // Search for matching entities
      const matchingEntities = canonicalEntities.filter((entity: any) => 
        entity.name.toLowerCase().includes(canonicalQuery)
      );
      
      // For each matching entity, use the videos from canonical entities
      for (const entity of matchingEntities) {
        // Add to stats
        stats.push({
          entity: entity.name,
          category: entity.category,
          videoCount: entity.videoCount,
          totalOccurrences: entity.videoCount // Use video count as occurrence count for now
        });
        
        // Add individual results for each video
        for (const videoId of entity.videos) {
          // Load video-specific context if available
          const videoIndexPath = path.join(dataLakePath, 'video_indexes', videoId);
          let context = '';
          let timestamp = '';
          
          try {
            const contextsPath = path.join(videoIndexPath, 'contexts.json');
            const contexts = JSON.parse(await fs.readFile(contextsPath, 'utf-8'));
            const entityContext = contexts[entity.name];
            if (entityContext && entityContext.length > 0) {
              context = entityContext[0].text || '';
              timestamp = entityContext[0].timestamp || '';
            }
          } catch (e) {
            // Context file might not exist
          }
          
          results.push({
            videoId,
            videoTitle: videoId.replace(/_/g, ' '),
            entity: entity.name,
            category: entity.category,
            context,
            timestamp,
            relevance: 1.0
          });
        }
      }
    } else {
      // Full text search mode
      // Search through all video contexts
      const videoIndexesPath = path.join(dataLakePath, 'video_indexes');
      
      try {
        const videoDirs = await fs.readdir(videoIndexesPath);
        
        for (const videoId of videoDirs) {
          if (videoId === '.DS_Store') continue;
          
          const videoPath = path.join(videoIndexesPath, videoId);
          
          try {
            // Load contexts for this video
            const contextsPath = path.join(videoPath, 'contexts.json');
            const contexts = JSON.parse(await fs.readFile(contextsPath, 'utf-8'));
            
            // Search through all contexts
            for (const [entityName, entityContexts] of Object.entries(contexts)) {
              for (const ctx of (entityContexts as any[])) {
                if (ctx.text && ctx.text.toLowerCase().includes(query)) {
                  results.push({
                    videoId,
                    videoTitle: videoId.replace(/_/g, ' '),
                    entity: entityName,
                    category: canonicalEntities.find((e: any) => e.name === entityName)?.category || 'Unknown',
                    context: ctx.text,
                    timestamp: ctx.timestamp || '',
                    relevance: 0.8
                  });
                }
              }
            }
          } catch (e) {
            // Context file might not exist for this video
          }
        }
      } catch (e) {
        console.error('Error reading video indexes:', e);
      }
    }
    
    // Sort results by relevance
    results.sort((a, b) => b.relevance - a.relevance);
    
    // Limit results to top 50
    const limitedResults = results.slice(0, 50);
    
    return NextResponse.json({ 
      results: limitedResults, 
      stats: stats.slice(0, 10) 
    });
    
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ 
      results: [], 
      stats: [],
      error: 'Search failed' 
    });
  }
}