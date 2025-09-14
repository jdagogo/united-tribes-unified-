import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

const VIDEOS_PATH = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/data/videos';

interface DeepSearchResult {
  source: string;
  type: 'book_excerpt' | 'video_transcript' | 'analysis';
  content: string;
  context: string;
  relevance: number;
  timestamp?: number;
  videoTitle?: string;
  entity?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { entities, originalQuery, bookExcerpts } = body;

    console.log('🔍 Deep Search for:', originalQuery);
    
    // Extract ONLY the most relevant entities from the query itself
    const queryLower = originalQuery.toLowerCase();
    const relevantEntities: string[] = [];
    const foundInQuery = new Set<string>();
    
    // Common words to exclude
    const excludeWords = new Set([
      'sam', 'robert', 'the band', 'the beatles', 'jack', 'linda', 'the patch',
      'tony', 'dave', 'john', 'paul', 'george', 'ringo', 'jimmy', 'billy',
      'the rolling stones', 'grateful dead', 'the roots', 'the byrds',
      'tell', 'me', 'all', 'about', 'what', 'where', 'when', 'why', 'how',
      'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with'
    ]);
    
    // First, look for specific full names mentioned in the query
    const namePatterns = [
      /bob(?:by|bie)?\s*neuwirth/gi,  // Matches Bob Neuwirth, Bobby Neuwirth, Bobbie Neuwirth
      /neuwirth/gi,  // Also match just Neuwirth alone
      /patti\s+smith/gi,
      /jim\s+carroll/gi,
      /robert\s+mapplethorpe/gi,
      /chelsea\s+hotel/gi,
      /just\s+kids/gi,
      /allen\s+ginsberg/gi,
      /william\s+burroughs/gi,
      /andy\s+warhol/gi
    ];
    
    for (const pattern of namePatterns) {
      const matches = originalQuery.match(pattern);
      if (matches) {
        matches.forEach(m => {
          const normalized = m.toLowerCase().trim();
          relevantEntities.push(normalized);
          foundInQuery.add(normalized);
        });
      }
    }
    
    // Then ONLY add entities that:
    // 1. Are explicitly mentioned in the query (not partial matches)
    // 2. Are longer than 5 characters
    // 3. Are not in the exclude list
    for (const entity of entities) {
      const entityLower = entity.toLowerCase().trim();
      
      // Skip if already found or excluded
      if (foundInQuery.has(entityLower) || excludeWords.has(entityLower)) {
        continue;
      }
      
      // Only include if the FULL entity appears in the query
      // Use word boundaries to avoid partial matches
      const entityRegex = new RegExp(`\\b${entityLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (entityLower.length > 5 && entityRegex.test(originalQuery)) {
        relevantEntities.push(entityLower);
        foundInQuery.add(entityLower);
      }
    }
    
    // If we found specific entities, use only those
    // If not, use a very limited set of the longest, most specific entities
    const searchEntities = relevantEntities.length > 0 ? 
                          relevantEntities : 
                          entities
                            .filter((e: string) => {
                              const el = e.toLowerCase();
                              return el.length > 8 && 
                                     !excludeWords.has(el) &&
                                     !el.includes('(') && // Exclude things like "(song)"
                                     !el.includes('where') &&
                                     !el.includes('what');
                            })
                            .sort((a: string, b: string) => b.length - a.length)
                            .slice(0, 5); // Only take top 5 longest entities
    
    console.log('📚 Searching for relevant entities:', searchEntities);

    const results: DeepSearchResult[] = [];

    // Step 1: Search through book excerpts we already have
    if (bookExcerpts && bookExcerpts.length > 0) {
      for (const excerpt of bookExcerpts) {
        // Search for more context around each entity mentioned
        const searchTerms = [originalQuery.toLowerCase(), ...entities.map((e: string) => e.toLowerCase())];
        
        for (const term of searchEntities) {
          if (excerpt.evidence && excerpt.evidence.toLowerCase().includes(term)) {
            results.push({
              source: `${excerpt.entity} → ${excerpt.target}`,
              type: 'book_excerpt',
              content: excerpt.evidence,
              context: `From "Just Kids" - ${excerpt.type}`,
              relevance: 100,
              entity: term
            });
          }
        }
      }
    }

    // Step 2: Deep search through video transcripts for ALL entities
    const folders = await fs.readdir(VIDEOS_PATH);
    
    for (const folder of folders) {
      if (folder.startsWith('.')) continue;
      
      const folderPath = path.join(VIDEOS_PATH, folder);
      const stat = await fs.stat(folderPath);
      
      if (!stat.isDirectory()) continue;
      
      try {
        // Read metadata
        const metadataPath = path.join(folderPath, 'metadata.json');
        const metadata = JSON.parse(await fs.readFile(metadataPath, 'utf-8'));
        
        // Read transcript
        const transcriptPath = path.join(folderPath, 'transcript.txt');
        const transcript = await fs.readFile(transcriptPath, 'utf-8').catch(() => null);
        
        if (transcript) {
          const transcriptLower = transcript.toLowerCase();
          
          // Search for each relevant entity in the transcript
          for (const entity of searchEntities) {
            const entityLower = entity.toLowerCase();
            
            if (transcriptLower.includes(entityLower)) {
              // Find all occurrences and extract context
              let searchIndex = 0;
              while ((searchIndex = transcriptLower.indexOf(entityLower, searchIndex)) !== -1) {
                // Extract context around the match (300 chars before and after)
                const contextStart = Math.max(0, searchIndex - 300);
                const contextEnd = Math.min(transcript.length, searchIndex + entityLower.length + 300);
                const context = transcript.substring(contextStart, contextEnd);
                
                // Try to extract actual timestamp from transcript
                let estimatedTime = 0;
                
                // Look for timestamp pattern [MM:SS] or [HH:MM:SS] before the match
                const beforeMatch = transcript.substring(Math.max(0, searchIndex - 100), searchIndex);
                const timestampMatch = beforeMatch.match(/\[(\d{1,2}:\d{2}(?::\d{2})?)\][^\[]*$/); 
                
                if (timestampMatch) {
                  // Parse the timestamp
                  const timeParts = timestampMatch[1].split(':').map(Number);
                  if (timeParts.length === 2) {
                    estimatedTime = timeParts[0] * 60 + timeParts[1]; // MM:SS
                  } else if (timeParts.length === 3) {
                    estimatedTime = timeParts[0] * 3600 + timeParts[1] * 60 + timeParts[2]; // HH:MM:SS
                  }
                } else {
                  // Fallback to position estimate if no timestamp found
                  const positionPercent = searchIndex / transcript.length;
                  estimatedTime = Math.floor(positionPercent * (metadata.duration || 3600));
                }
                
                results.push({
                  source: metadata.title || folder,
                  type: 'video_transcript',
                  content: context,
                  context: `Video transcript discussing "${entity}"`,
                  relevance: 85,
                  timestamp: estimatedTime,
                  videoTitle: metadata.title,
                  videoFolder: folder,
                  videoId: metadata.video_id || metadata.videoId || null,
                  entity: entity
                });
                
                searchIndex += entityLower.length;
                
                // Take up to 5 matches per entity per video
                if (results.filter(r => r.source === (metadata.title || folder) && r.entity === entity).length >= 5) {
                  break;
                }
              }
            }
          }
        }
        
        // Also check analysis files
        const analysisPath = path.join(folderPath, 'analysis.md');
        const analysis = await fs.readFile(analysisPath, 'utf-8').catch(() => null);
        
        if (analysis) {
          const analysisLower = analysis.toLowerCase();
          
          for (const entity of searchEntities) {
            const entityLower = entity.toLowerCase();
            if (analysisLower.includes(entityLower)) {
              // Extract relevant section
              const index = analysisLower.indexOf(entity.toLowerCase());
              const contextStart = Math.max(0, index - 200);
              const contextEnd = Math.min(analysis.length, index + 200);
              const context = analysis.substring(contextStart, contextEnd);
              
              results.push({
                source: metadata.title || folder,
                type: 'analysis',
                content: context,
                context: `Video analysis mentioning "${entity}"`,
                relevance: 70,
                videoTitle: metadata.title,
                videoFolder: folder,
                videoId: metadata.video_id || metadata.videoId || null,
                entity: entity
              });
            }
          }
        }
      } catch (error) {
        // Skip files with errors
      }
    }

    // Sort by relevance and limit results
    results.sort((a, b) => b.relevance - a.relevance);
    
    // IMPORTANT: Only return results that actually found the searched entities
    // Filter out results that don't contain any of the relevant search terms
    const filteredResults = results.filter(r => {
      // Check if the content actually contains one of our search entities
      const contentLower = r.content.toLowerCase();
      return searchEntities.some(entity => {
        const entityLower = entity.toLowerCase();
        // Use word boundaries for more accurate matching
        const regex = new RegExp(`\\b${entityLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        return regex.test(contentLower);
      });
    });
    
    // Group results by type for better organization
    const groupedResults = {
      bookExcerpts: filteredResults.filter(r => r.type === 'book_excerpt').slice(0, 10),
      videoTranscripts: filteredResults.filter(r => r.type === 'video_transcript').slice(0, 15),
      analyses: filteredResults.filter(r => r.type === 'analysis').slice(0, 10)
    };

    return NextResponse.json({
      query: originalQuery,
      totalResults: filteredResults.length,
      results: groupedResults,
      entities: searchEntities,
      message: filteredResults.length === 0 ? 
        `No passages found containing: ${searchEntities.join(', ')}` : 
        undefined
    });
  } catch (error: any) {
    console.error('Deep Search Error:', error);
    return NextResponse.json(
      { error: 'Deep search failed', details: error.message },
      { status: 500 }
    );
  }
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}