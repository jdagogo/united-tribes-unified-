import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const DATA_LAKE_PATH = path.join(process.cwd(), 'data', 'data-lake.json');
const VIDEOS_PATH = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/data/videos';

interface DataLake {
  bookPassages: Array<{
    id: string;
    folderName: string;
    timestamp: string;
    content: string;
    context: string;
    metadata?: {
      title?: string;
      videoId?: string;
      channel?: string;
    };
    isJustKidsRelated: boolean;
    bookMentions?: string[];
  }>;
  entities: {
    people: Record<string, number>;
    books: Record<string, number>;
    places: Record<string, number>;
    concepts: Record<string, number>;
  };
  connections: Array<{
    from: string;
    to: string;
    relationship: string;
    source: {
      folderName: string;
      title?: string;
      context?: string;
    };
    extracted: string;
  }>;
  searchIndex: Record<string, any>;
  timestampIndex: Record<string, any>;
}

let dataLakeCache: DataLake | null = null;

async function loadDataLake(): Promise<DataLake> {
  if (dataLakeCache) return dataLakeCache;
  
  try {
    const data = await fs.readFile(DATA_LAKE_PATH, 'utf-8');
    dataLakeCache = JSON.parse(data);
    return dataLakeCache!;
  } catch (error) {
    console.error('Error loading data lake:', error);
    // Return empty structure if file doesn't exist
    return {
      bookPassages: [],
      entities: { people: {}, books: {}, places: {}, concepts: {} },
      connections: [],
      searchIndex: {},
      timestampIndex: {}
    };
  }
}

function generateNarrative(query: string, dataLake: DataLake, searchResults: any): string {
  const queryLower = query.toLowerCase();
  
  // Extract key entities from results
  const mentionedPeople = new Set<string>();
  const mentionedBooks = new Set<string>();
  
  searchResults.bookPassages.forEach((passage: any) => {
    // Extract entities from passage text
    const passageText = (passage.content || passage.context || '').toLowerCase();
    Object.keys(dataLake.entities.people).forEach(person => {
      if (passageText.includes(person.toLowerCase())) {
        mentionedPeople.add(person);
      }
    });
    Object.keys(dataLake.entities.books).forEach(book => {
      if (passageText.includes(book.toLowerCase())) {
        mentionedBooks.add(book);
      }
    });
  });
  
  // Build contextual narrative
  let narrative = '';
  
  if (queryLower.includes('jim carroll') && queryLower.includes('patti smith')) {
    narrative = `Jim Carroll and Patti Smith: Voices from the Chelsea Hotel Era

Based on the content in your data lake, Jim Carroll and Patti Smith were key figures in New York's 1970s poetry and punk scene. Jim Carroll hosted the influential Tuesday night open mic sessions where Patti Smith and other emerging artists performed their early work.

`;
  } else if (queryLower.includes('just kids')) {
    const justKidsCount = searchResults.bookPassages.filter((p: any) => p.isJustKidsRelated).length;
    narrative = `"Just Kids" by Patti Smith: A Memoir of Art and Friendship

Your data lake contains ${justKidsCount} passages related to "Just Kids", Patti Smith's memoir about her relationship with Robert Mapplethorpe and their time at the Chelsea Hotel.

`;
  } else if (queryLower.includes('bob dylan')) {
    const dylanEntity = dataLake.entities.people['Bob Dylan'];
    const dylanMentions = dylanEntity?.mentions?.length || 0;
    narrative = `Bob Dylan: The Voice of a Generation

Your data lake contains ${dylanMentions} references to Bob Dylan across your video collection, making him one of the most discussed figures in your content.

`;
  }
  
  // Add discovered connections
  if (searchResults.connections.length > 0) {
    narrative += `Key Connections Found:\n`;
    const uniqueConnections = new Map();
    searchResults.connections.slice(0, 5).forEach((conn: any) => {
      const key = `${conn.from} → ${conn.to}`;
      if (!uniqueConnections.has(key)) {
        uniqueConnections.set(key, conn);
        narrative += `• ${conn.from} and ${conn.to}: ${conn.relationship}\n`;
      }
    });
    narrative += '\n';
  }
  
  // Add summary of findings
  narrative += `Your search revealed ${searchResults.bookPassages.length} book passages, ${searchResults.connections.length} entity connections, and content from ${new Set(searchResults.bookPassages.map((p: any) => p.folderName)).size} different videos in your collection.`;
  
  return narrative;
}

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();
    const queryLower = query.toLowerCase();
    
    // Load data lake
    const dataLake = await loadDataLake();
    
    // Search book passages - search across ALL media content
    const bookPassages = dataLake.bookPassages.filter(passage => {
      const contentLower = (passage.content || '').toLowerCase();
      const contextLower = (passage.context || '').toLowerCase();
      
      // Special handling for "Just Kids" - return all Just Kids related passages
      if (queryLower.includes('just kids')) {
        return passage.isJustKidsRelated === true;
      }
      
      // Smart search - look for key terms in ALL content
      const searchTerms = queryLower.split(/\s+/)
        .filter(term => term.length > 2)
        .filter(term => !['what', 'where', 'when', 'about', 'their', 'with', 'the', 'and', 'for'].includes(term));
      
      // If no valid search terms after filtering, return false
      if (searchTerms.length === 0) return false;
      
      // For multi-word searches, require ALL terms to be present
      // For single word, just that word
      const fullText = contentLower + ' ' + contextLower + ' ' + 
                      (passage.bookMentions ? passage.bookMentions.join(' ').toLowerCase() : '');
      
      return searchTerms.every(term => fullText.includes(term));
    });
    
    // Sort by relevance (prioritize Just Kids passages for relevant queries)
    bookPassages.sort((a, b) => {
      if (queryLower.includes('just kids') || queryLower.includes('patti smith')) {
        if (a.isJustKidsRelated && !b.isJustKidsRelated) return -1;
        if (b.isJustKidsRelated && !a.isJustKidsRelated) return 1;
      }
      return 0;
    });
    
    // Search connections - require ALL search terms to match
    const connections = dataLake.connections.filter(conn => {
      const fromLower = (conn.from || '').toLowerCase();
      const toLower = (conn.to || '').toLowerCase();
      const relationshipLower = (conn.relationship || '').toLowerCase();
      const contextLower = (conn.source?.context || '').toLowerCase();
      
      const searchTerms = queryLower.split(/\s+/)
        .filter(term => term.length > 2) // Changed to > 2 to be consistent
        .filter(term => !['what', 'where', 'when', 'about', 'their', 'with', 'the', 'and', 'for'].includes(term));
      
      if (searchTerms.length === 0) return false;
      
      // Combine all text for this connection
      const fullText = fromLower + ' ' + toLower + ' ' + relationshipLower + ' ' + contextLower;
      
      // Require ALL terms to be present
      return searchTerms.every(term => fullText.includes(term));
    });
    
    // Get relevant entities
    const entities: string[] = [];
    const searchTerms = queryLower.split(/\s+/).filter(term => term.length > 3);
    
    Object.keys(dataLake.entities.people).forEach(person => {
      if (searchTerms.some(term => person.toLowerCase().includes(term))) {
        entities.push(person);
      }
    });
    
    // Build response in the same format as the external API
    const searchResults = {
      bookPassages: bookPassages.slice(0, 20),
      connections: connections.slice(0, 10)
    };
    
    const narrative = generateNarrative(query, dataLake, searchResults);
    
    // Format book passages as connections for display
    const formattedConnections = [];
    
    // Group book passages by type
    const justKidsPassages = bookPassages.filter(p => p.isJustKidsRelated);
    const bookMentions = bookPassages.filter(p => !p.isJustKidsRelated && p.bookMentions && p.bookMentions.length > 0);
    const otherPassages = bookPassages.filter(p => !p.isJustKidsRelated && (!p.bookMentions || p.bookMentions.length === 0));
    
    if (justKidsPassages.length > 0) {
      formattedConnections.push({
        entity: 'Patti Smith',
        connection_count: justKidsPassages.length,
        top_connections: justKidsPassages.slice(0, 5).map(p => ({
          target: 'Just Kids',
          type: 'book_excerpt',
          evidence: p.context || p.content,
          confidence: 0.9,
          videoFolder: p.folderName,
          timestamp: p.timestamp
        }))
      });
    }
    
    // Add entity connections
    const entityGroups = new Map();
    connections.forEach(conn => {
      const sourceEntity = conn.from;
      if (!entityGroups.has(sourceEntity)) {
        entityGroups.set(sourceEntity, []);
      }
      entityGroups.get(sourceEntity).push({
        target: conn.to,
        type: 'connection',
        evidence: conn.relationship,
        confidence: 0.9,
        videoFolder: conn.source?.folderName,
        timestamp: 0
      });
    });
    
    entityGroups.forEach((conns, entity) => {
      formattedConnections.push({
        entity,
        connection_count: conns.length,
        top_connections: conns.slice(0, 5)
      });
    });
    
    // Get videos that actually have matching content
    // Group bookPassages by video folder to only include videos with real matches
    const videoMatches = new Map<string, any[]>();
    
    bookPassages.forEach(passage => {
      if (passage.folderName) {
        if (!videoMatches.has(passage.folderName)) {
          videoMatches.set(passage.folderName, []);
        }
        videoMatches.get(passage.folderName)!.push(passage);
      }
    });
    
    connections.forEach(conn => {
      if (conn.source?.folderName) {
        if (!videoMatches.has(conn.source.folderName)) {
          videoMatches.set(conn.source.folderName, []);
        }
        videoMatches.get(conn.source.folderName)!.push(conn);
      }
    });
    
    const videos = [];
    const analyses = [];
    
    // Only process videos that actually have matches
    for (const [folder, matches] of Array.from(videoMatches.entries()).slice(0, 10)) {
      try {
        const metadataPath = path.join(VIDEOS_PATH, folder, 'metadata.json');
        const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
        
        // Try to load analysis for this video
        let analysisContent = null;
        try {
          const analysisPath = path.join(VIDEOS_PATH, folder, 'analysis.md');
          const analysisText = await fs.readFile(analysisPath, 'utf-8');
          
          // Extract a short summary from the analysis (first meaningful paragraph)
          const lines = analysisText.split('\n').filter(line => line.trim());
          const summaryStart = lines.findIndex(line => !line.startsWith('#') && line.length > 50);
          if (summaryStart >= 0) {
            analysisContent = lines[summaryStart].substring(0, 200) + '...';
            
            // Add to analyses array
            analyses.push({
              videoFolder: folder,
              summary: analysisContent,
              entity: 'video_analysis'
            });
          }
        } catch (err) {
          // No analysis file
        }
        
        // Create meaningful evidence based on actual matches
        const matchCount = matches.length;
        const evidenceText = matchCount === 1 
          ? `Found 1 match for "${query}"`
          : `Found ${matchCount} matches for "${query}"`;
        
        videos.push({
          folder,
          title: metadata.title || folder,
          relevance: Math.min(100, 70 + matchCount * 5), // More matches = higher relevance
          matchType: 'search' as const,
          evidence: evidenceText,
          analysis: analysisContent,
          matchCount: matchCount,
          metadata: {
            video_id: metadata.video_id || metadata.videoId,
            channel: metadata.channel,
            duration: metadata.duration
          }
        });
      } catch (error) {
        // Skip if metadata not found
      }
    }
    
    return NextResponse.json({
      query,
      dataLake: {
        narrative,
        connections: {
          direct_connections: formattedConnections
        },
        entities
      },
      videos,
      deepSearch: {
        query,
        totalResults: bookPassages.length + connections.length,
        results: {
          bookExcerpts: bookPassages.slice(0, 10).map(p => ({
            source: p.metadata?.title || p.folderName,
            content: p.content,
            context: p.context,
            entity: p.bookMentions?.join(', ') || 'book_passage'
          })),
          videoTranscripts: bookPassages.map(p => {
            // Parse timestamp - handle both "MM:SS" and potential "H:MM:SS" formats
            const timeParts = p.timestamp.split(':').map(s => parseInt(s) || 0);
            let totalSeconds = 0;
            if (timeParts.length === 2) {
              // MM:SS format
              totalSeconds = timeParts[0] * 60 + timeParts[1];
            } else if (timeParts.length === 3) {
              // H:MM:SS format
              totalSeconds = timeParts[0] * 3600 + timeParts[1] * 60 + timeParts[2];
            }
            
            // Create a meaningful description for the timestamp
            let entity = p.content;
            if (p.isJustKidsRelated) {
              entity = `Just Kids: "${p.content.substring(0, 50)}..."`;
            } else if (p.bookMentions && p.bookMentions.length > 0) {
              entity = `${p.bookMentions[0]}: "${p.content.substring(0, 50)}..."`;
            } else {
              entity = `"${p.content.substring(0, 60)}..."`;
            }
            
            return {
              source: p.metadata?.title || p.folderName,
              type: 'video_transcript',
              content: p.content,
              context: p.context,
              relevance: 85,
              timestamp: totalSeconds,
              videoTitle: p.metadata?.title || p.folderName,
              videoFolder: p.folderName,
              videoId: p.metadata?.videoId,
              entity: entity
            };
          }).slice(0, 15),
          analyses: analyses
        },
        entities,
        message: bookPassages.length === 0 ? 'No passages found for your query' : undefined
      }
    });
  } catch (error: any) {
    console.error('Unified data lake search error:', error);
    return NextResponse.json(
      { error: 'Search failed', details: error.message },
      { status: 500 }
    );
  }
}