import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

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
  metadata: any;
  timestamps?: Array<{
    time: number;
    text: string;
    type: string;
  }>;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get('q') || '';
  const searchType = searchParams.get('type') || 'all'; // all, text, entity
  const limit = parseInt(searchParams.get('limit') || '20');
  
  if (!query) {
    return NextResponse.json({ 
      results: [], 
      query: '', 
      type: searchType,
      message: 'Please provide a search query' 
    });
  }

  try {
    // Try to use local data-lake or fallback to YouTube Analysis Viewer location
    const possiblePaths = [
      path.join(process.cwd(), 'data-lake'),
      path.join('/Users/j.d.heilprin/youtube-transcript-analysis', 'data-lake'),
      path.join('/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer', 'data-lake')
    ];
    
    let dataLakePath = possiblePaths[0];
    for (const p of possiblePaths) {
      try {
        await fs.access(p);
        dataLakePath = p;
        break;
      } catch {}
    }
    
    // Load indexes
    const [fullTextIndex, entityIndex, videoMetadata, invertedIndex, tfidfScores, entityAliases] = await Promise.all([
      fs.readFile(path.join(dataLakePath, 'full_text_index.json'), 'utf-8').then(JSON.parse).catch(() => ({})),
      fs.readFile(path.join(dataLakePath, 'entity_index.json'), 'utf-8').then(JSON.parse).catch(() => ({})),
      fs.readFile(path.join(dataLakePath, 'video_metadata.json'), 'utf-8').then(JSON.parse).catch(() => ({})),
      fs.readFile(path.join(dataLakePath, 'inverted_index.json'), 'utf-8').then(JSON.parse).catch(() => ({})),
      fs.readFile(path.join(dataLakePath, 'tfidf_scores.json'), 'utf-8').then(JSON.parse).catch(() => ({})),
      fs.readFile(path.join(dataLakePath, 'entity_aliases.json'), 'utf-8').then(JSON.parse).catch(() => ({}))
    ]);

    // Resolve entity aliases
    let expandedQueries = [query];
    let entityKey = null;
    let contextWords: string[] = [];
    let requiresContext = false;
    let minContextMatches = 2; // default minimum
    
    // Check if query matches any entity or alias
    const queryLower = query.toLowerCase();
    for (const [key, entityData] of Object.entries(entityAliases)) {
      const entity = entityData as any;
      const primaryLower = entity.primary.toLowerCase();
      
      // For transcript search, don't do any entity resolution - just search literally
      if (searchType === 'text') {
        // Skip entity resolution for transcript search
        continue;
      }
      
      // Check for exact match with primary name (e.g., "Charlie Parker")
      if (primaryLower === queryLower) {
        entityKey = key;
        // Entity/All search: expand to include phrase aliases and contextual single words
        expandedQueries = [entity.primary];
        if (entity.phraseAliases) {
          expandedQueries.push(...entity.phraseAliases);
        }
        // Also search for contextual aliases when we have the full name
        if (entity.contextualAliases) {
          expandedQueries.push(...entity.contextualAliases.map((ca: any) => ca.alias));
        }
        contextWords = entity.contextWords || [];
        break;
      }
      
      // Check if query matches any phrase aliases (e.g., "Bird Parker")
      if (entity.phraseAliases?.some((alias: string) => alias.toLowerCase() === queryLower)) {
        entityKey = key;
        expandedQueries = [entity.primary, ...entity.phraseAliases];
        contextWords = entity.contextWords || [];
        break;
      }
      
      // Check contextual aliases (single words like "Bird", "Charlie", "Parker")
      if (entity.contextualAliases) {
        const contextualMatch = entity.contextualAliases.find((ca: any) => 
          ca.alias.toLowerCase() === queryLower
        );
        if (contextualMatch) {
          entityKey = key;
          // For contextual aliases, only search for that term with context verification
          expandedQueries = [query];
          contextWords = contextualMatch.requiresContext;
          requiresContext = true;
          minContextMatches = contextualMatch.minContextWords || 2;
          break;
        }
      }
      
      // Legacy support for old format
      if (entity.aliases?.some((alias: string) => alias.toLowerCase() === queryLower)) {
        entityKey = key;
        expandedQueries = [entity.primary, ...entity.aliases];
        contextWords = entity.contextWords || [];
        break;
      }
    }

    let results: SearchResult[] = [];
    
    // Process original query
    const allWords = queryLower.split(/\s+/);
    const queryWords = allWords.filter(w => w.length > 2);
    
    // For phrase searches, also search for the full phrase
    const phraseSearch = allWords.length > 1;
    
    // Handle different search types
    if (searchType === 'entity') {
      // Entity search with expanded aliases
      const allEntityResults: SearchResult[] = [];
      for (const expandedQuery of expandedQueries) {
        const entityResults = searchEntities(expandedQuery, entityIndex, videoMetadata);
        allEntityResults.push(...entityResults);
      }
      results = deduplicateResults(allEntityResults);
    } else if (searchType === 'text') {
      // Text search with all expanded queries
      const allTextResults: SearchResult[] = [];
      for (const expandedQuery of expandedQueries) {
        const expandedLower = expandedQuery.toLowerCase();
        const expandedWords = expandedLower.split(/\s+/).filter(w => w.length > 2);
        const textResults = searchFullText(expandedWords, fullTextIndex, invertedIndex, tfidfScores, videoMetadata, 'text', expandedLower, contextWords, requiresContext, minContextMatches);
        allTextResults.push(...textResults);
      }
      results = deduplicateResults(allTextResults);
    } else if (searchType === 'all') {
      // Combine both searches with expanded queries
      const allResults: SearchResult[] = [];
      
      for (const expandedQuery of expandedQueries) {
        const entityResults = searchEntities(expandedQuery, entityIndex, videoMetadata);
        allResults.push(...entityResults);
        
        const expandedLower = expandedQuery.toLowerCase();
        const expandedWords = expandedLower.split(/\s+/).filter(w => w.length > 2);
        const textResults = searchFullText(expandedWords, fullTextIndex, invertedIndex, tfidfScores, videoMetadata, 'all', expandedLower, contextWords, requiresContext, minContextMatches);
        allResults.push(...textResults);
      }
      
      results = deduplicateResults(allResults);
    }
    
    // Combine and deduplicate results
    let uniqueResults = deduplicateResults(results);
    
    // Final validation: ensure results actually contain the search terms
    // This is especially important for "all" mode
    if (queryWords.length > 0) {
      uniqueResults = uniqueResults.filter(result => {
        // Check if any context contains the search terms
        const hasValidContext = result.contexts.some(ctx => {
          const ctxLower = ctx.text.toLowerCase().replace(/<[^>]*>/g, ''); // Remove HTML
          // Check for full phrase
          if (ctxLower.includes(queryLower)) return true;
          // Check if all words present (for multi-word queries)
          if (queryWords.length > 1) {
            return queryWords.every(word => ctxLower.includes(word));
          }
          // Single word check
          return queryWords.some(word => ctxLower.includes(word));
        });
        
        // Also check title for entities
        const titleLower = result.title.toLowerCase();
        const hasInTitle = titleLower.includes(queryLower) || 
          (queryWords.length > 1 && queryWords.every(word => titleLower.includes(word)));
        
        return hasValidContext || hasInTitle;
      });
    }
    
    // Sort by relevance
    uniqueResults.sort((a, b) => b.relevance - a.relevance);
    
    // Add related entities and timestamps for each result
    for (const result of uniqueResults) {
      result.entities = findRelatedEntities(result.video_id, entityIndex);
      result.timestamps = extractTimestamps(result.contexts);
    }
    
    return NextResponse.json({
      results: uniqueResults.slice(0, limit),
      query,
      type: searchType,
      totalResults: uniqueResults.length,
      expandedTerms: expandedQueries.length > 1 ? expandedQueries : undefined,
      entityKey: entityKey
    });
    
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ 
      error: 'Search failed', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}

function extractTimestamps(contexts: Array<{text: string; type: string; position?: number}>): Array<{time: number; text: string; type: string}> {
  const timestamps: Array<{time: number; text: string; type: string}> = [];
  
  for (const context of contexts) {
    // Extract timestamps in format [MM:SS] or **[MM:SS]**
    const timestampRegex = /\*?\*?\[(\d{1,3}):(\d{2})\]\*?\*?/g;
    let match;
    
    while ((match = timestampRegex.exec(context.text)) !== null) {
      const minutes = parseInt(match[1]);
      const seconds = parseInt(match[2]);
      const totalSeconds = minutes * 60 + seconds;
      
      // Get surrounding text for context
      const startIndex = Math.max(0, match.index - 20);
      const endIndex = Math.min(context.text.length, match.index + match[0].length + 50);
      const surroundingText = context.text.substring(startIndex, endIndex)
        .replace(/<\/?mark>/g, '') // Remove mark tags
        .replace(/\*?\*?\[\d{1,3}:\d{2}\]\*?\*?/g, ''); // Remove timestamp itself
      
      timestamps.push({
        time: totalSeconds,
        text: surroundingText.trim(),
        type: context.type
      });
    }
    
    // If no timestamps found but we have a position, estimate based on average speaking rate
    if (timestamps.length === 0 && context.position) {
      // Rough estimate: 150 words per minute
      const estimatedTime = Math.floor((context.position / 150) * 60);
      timestamps.push({
        time: estimatedTime,
        text: context.text.replace(/<\/?mark>/g, '').substring(0, 100),
        type: context.type
      });
    }
  }
  
  // Sort by time and deduplicate close timestamps
  timestamps.sort((a, b) => a.time - b.time);
  
  const deduped: typeof timestamps = [];
  for (const ts of timestamps) {
    if (deduped.length === 0 || Math.abs(ts.time - deduped[deduped.length - 1].time) > 5) {
      deduped.push(ts);
    }
  }
  
  return deduped.slice(0, 5); // Return up to 5 timestamps
}

function searchEntities(
  query: string, 
  entityIndex: any, 
  videoMetadata: any
): SearchResult[] {
  const results: SearchResult[] = [];
  const queryLower = query.toLowerCase();
  const queryWords = queryLower.split(/\s+/);
  
  // Search for exact and partial entity matches
  for (const [entity, references] of Object.entries(entityIndex)) {
    const entityLower = entity.toLowerCase();
    
    let relevance = 0;
    if (entityLower === queryLower) {
      relevance = 100; // Exact match
    } else if (entityLower.includes(queryLower)) {
      relevance = 50 + (queryLower.length / entityLower.length) * 30; // Partial match
    } else if (queryWords.length > 1) {
      // For multi-word queries, require ALL words to be in the entity
      const hasAllWords = queryWords.every(word => entityLower.includes(word));
      if (hasAllWords) {
        // Check if words are close together
        const positions = queryWords.map(w => entityLower.indexOf(w));
        const minPos = Math.min(...positions);
        const maxPos = Math.max(...positions);
        const maxWordLength = Math.max(...queryWords.map(w => w.length));
        if ((maxPos - minPos) <= queryLower.length + 10) {
          relevance = 40; // Words are close together
        } else {
          continue; // Words too far apart
        }
      } else {
        continue; // Not all words found
      }
    } else {
      continue; // No match for single word
    }
    
    // Group references by video
    const videoRefs: Record<string, any[]> = {};
    for (const ref of references as any[]) {
      if (!videoRefs[ref.video_id]) {
        videoRefs[ref.video_id] = [];
      }
      videoRefs[ref.video_id].push(ref);
    }
    
    // Create result for each video
    for (const [videoId, refs] of Object.entries(videoRefs)) {
      const metadata = videoMetadata[videoId] || { title: videoId };
      
      results.push({
        video_id: videoId,
        title: metadata.title,
        relevance: relevance + refs.length * 2, // Boost by number of occurrences
        contexts: refs.slice(0, 3).map((ref: any) => ({
          text: highlightText(ref.context || '', query),
          type: 'entity' as const,
        })),
        entities: [entity],
        metadata
      });
    }
  }
  
  return results;
}

function searchFullText(
  queryWords: string[], 
  fullTextIndex: any,
  invertedIndex: any,
  tfidfScores: any,
  videoMetadata: any,
  searchType: string = 'all',
  fullQuery: string = '',
  contextWords: string[] = [],
  requiresContext: boolean = false,
  minContextMatches: number = 2
): SearchResult[] {
  const results: SearchResult[] = [];
  const videoScores: Record<string, number> = {};
  const videoContexts: Record<string, any[]> = {};
  
  // Find videos containing ALL query words (for phrase search)
  const matchingVideos = new Set<string>();
  
  if (queryWords.length > 0) {
    // Start with videos containing the first word
    const firstWordVideos = invertedIndex[queryWords[0]] || [];
    
    // Filter to only videos that contain ALL words
    for (const videoId of firstWordVideos) {
      const hasAllWords = queryWords.every(word => {
        const videos = invertedIndex[word] || [];
        return videos.includes(videoId);
      });
      
      if (hasAllWords) {
        matchingVideos.add(videoId);
      }
    }
  }
  
  // Calculate relevance scores
  for (const videoId of matchingVideos) {
    let score = 0;
    const contexts: any[] = [];
    
    for (const word of queryWords) {
      const tfidfKey = `${word}|${videoId}`;
      const tfidfScore = tfidfScores[tfidfKey] || 0;
      score += tfidfScore;
      
      // Get contexts for this word
      const wordOccurrences = fullTextIndex[word] || [];
      let videoOccs = wordOccurrences.filter((occ: any) => occ.video_id === videoId);
      
      // Filter by type if in text mode
      if (searchType === 'text') {
        videoOccs = videoOccs.filter((occ: any) => occ.type === 'transcript');
      }
      
      // For multi-word queries, only add contexts that contain ALL words or the full phrase
      if (queryWords.length > 1) {
        videoOccs = videoOccs.filter((occ: any) => {
          const contextLower = (occ.context || '').toLowerCase();
          // Check if context contains the full phrase
          if (contextLower.includes(fullQuery)) {
            return true;
          }
          // For non-exact matches, check if all words appear very close together
          // Calculate the span between first and last word occurrence
          const positions = queryWords.map(w => contextLower.indexOf(w)).filter(p => p !== -1);
          if (positions.length !== queryWords.length) {
            return false; // Not all words found
          }
          const minPos = Math.min(...positions);
          const maxPos = Math.max(...positions);
          const maxWordLength = Math.max(...queryWords.map(w => w.length));
          // Words should be within roughly 2-3 words of each other
          const maxSpan = queryWords.join(' ').length + 10; // Allow for some variation
          return (maxPos - minPos) <= maxSpan + maxWordLength;
        });
      }
      
      // If we have context words (for entity disambiguation)
      // Skip context filtering for transcript search - we want ALL occurrences
      if (contextWords.length > 0 && videoOccs.length > 0 && searchType !== 'text') {
        // Filter out occurrences that don't have sufficient context
        if (requiresContext) {
          videoOccs = videoOccs.filter((occ: any) => {
            const contextLower = (occ.context || '').toLowerCase();
            // Require minimum context words (e.g., 3 for "Charlie", 2 for "Bird")
            const contextMatches = contextWords.filter(cw => contextLower.includes(cw.toLowerCase())).length;
            return contextMatches >= minContextMatches;
          });
        } else {
          // Just boost relevance for multi-word queries
          for (const occ of videoOccs) {
            const contextLower = (occ.context || '').toLowerCase();
            const contextBoost = contextWords.filter(cw => contextLower.includes(cw.toLowerCase())).length;
            if (contextBoost > 0) {
              score += contextBoost * 5; // Boost score for each context word found
            }
          }
        }
      }
      
      contexts.push(...videoOccs.slice(0, 2));
    }
    
    videoScores[videoId] = score;
    videoContexts[videoId] = contexts;
  }
  
  // Create results
  for (const [videoId, score] of Object.entries(videoScores)) {
    const metadata = videoMetadata[videoId] || { title: videoId };
    const contexts = videoContexts[videoId] || [];
    
    // Skip videos with no contexts when in text mode
    if (searchType === 'text' && contexts.length === 0) {
      continue;
    }
    
    results.push({
      video_id: videoId,
      title: metadata.title,
      relevance: score * 10, // Scale up for display
      contexts: contexts.slice(0, 3).map((ctx: any) => ({
        text: highlightText(ctx.context || '', fullQuery || queryWords.join(' ')),
        type: ctx.type as 'analysis' | 'transcript',
        position: ctx.position,
        timestamp: ctx.timestamp || ctx.position // Include timestamp if available
      })),
      entities: [],
      metadata
    });
  }
  
  return results;
}

function deduplicateResults(results: SearchResult[]): SearchResult[] {
  const seen = new Map<string, SearchResult>();
  
  for (const result of results) {
    const existing = seen.get(result.video_id);
    if (existing) {
      // Merge results for same video
      existing.relevance = Math.max(existing.relevance, result.relevance);
      existing.contexts = [...existing.contexts, ...result.contexts].slice(0, 5);
      existing.entities = [...new Set([...existing.entities, ...result.entities])];
    } else {
      seen.set(result.video_id, result);
    }
  }
  
  return Array.from(seen.values());
}

function findRelatedEntities(videoId: string, entityIndex: any): string[] {
  const entities: string[] = [];
  
  for (const [entity, references] of Object.entries(entityIndex)) {
    const refs = references as any[];
    if (refs.some(ref => ref.video_id === videoId)) {
      entities.push(entity);
    }
  }
  
  return entities.slice(0, 10); // Limit to 10 entities
}

function highlightText(text: string, query: string): string {
  const words = query.toLowerCase().split(/\s+/);
  let highlighted = text;
  
  for (const word of words) {
    if (word.length > 2) {
      const regex = new RegExp(`\\b(${word})\\b`, 'gi');
      highlighted = highlighted.replace(regex, '<mark>$1</mark>');
    }
  }
  
  return highlighted;
}