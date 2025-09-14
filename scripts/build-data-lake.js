#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Comprehensive Data Indexer for Video Transcripts
 * Scans video folders, extracts book passages, identifies entities, and builds knowledge graph
 */

class DataIndexer {
  constructor(videoDataPath, outputPath) {
    this.videoDataPath = videoDataPath;
    this.outputPath = outputPath;
    this.dataLake = {
      metadata: {
        createdAt: new Date().toISOString(),
        totalVideos: 0,
        processedVideos: 0,
        version: '1.0.0'
      },
      bookPassages: [],
      entities: {
        people: {},
        places: {},
        books: {},
        events: {},
        concepts: {}
      },
      connections: [],
      searchIndex: {},
      timestampIndex: {}
    };
    
    // Book mention patterns - focusing on actual book content and quotes
    this.bookPatterns = [
      // Direct book mentions
      /(?:in the book|the book)\s+"([^"]+)"/gi,
      /(?:in|from)\s+["']([^"']+)["']\s+(?:book|memoir|autobiography)/gi,
      /"Just Kids"(?:\s+by\s+Patti\s+Smith)?/gi,
      /Just Kids(?:\s+by\s+Patti\s+Smith)?/gi,
      
      // Writing patterns
      /(?:writes|wrote|mentions|describes|tells)\s+(?:about|that|how)/gi,
      /(?:in|from)\s+(?:her|his|the)\s+(?:book|memoir|autobiography|writing)/gi,
      
      // Quote patterns
      /(?:she|he)\s+(?:writes|says|mentions):\s*["']([^"']+)["']/gi,
      /(?:as|when)\s+(?:she|he)\s+(?:writes|wrote|says|said)/gi,
      
      // Passage indicators
      /(?:passage|excerpt|quote)\s+from/gi,
      /(?:reads|reading)\s+from/gi
    ];
    
    // Entity patterns for people, places, books
    this.entityPatterns = {
      people: [
        /\b([A-Z][a-z]+\s+[A-Z][a-z]+)\b/g,
        /\b(Patti\s+Smith|Bob\s+Dylan|Robert\s+Mapplethorpe|Lou\s+Reed|Andy\s+Warhol)\b/g
      ],
      books: [
        /"([^"]+)"/g,
        /\b(Just\s+Kids|M\s+Train|Year\s+of\s+the\s+Monkey)\b/g
      ],
      places: [
        /\b(New\s+York|Chelsea\s+Hotel|CBGB|Brooklyn|Manhattan|The\s+Factory)\b/g
      ],
      concepts: [
        /\b(poetry|art|photography|music|punk|rock|creativity|inspiration)\b/g
      ]
    };
    
    // Connection patterns
    this.connectionPatterns = [
      /(\w+(?:\s+\w+)*)\s+(?:worked\s+with|collaborated\s+with|knew|met)\s+(\w+(?:\s+\w+)*)/gi,
      /(\w+(?:\s+\w+)*)\s+(?:influenced|inspired)\s+(\w+(?:\s+\w+)*)/gi,
      /(\w+(?:\s+\w+)*)\s+(?:and|&)\s+(\w+(?:\s+\w+)*)\s+(?:were|lived|stayed)/gi
    ];
  }

  /**
   * Main processing function
   */
  async processAllVideos() {
    console.log('Starting comprehensive data indexing...');
    console.log(`Scanning: ${this.videoDataPath}`);
    
    try {
      const videoFolders = this.getVideoFolders();
      this.dataLake.metadata.totalVideos = videoFolders.length;
      
      console.log(`Found ${videoFolders.length} video folders`);
      
      for (const folder of videoFolders) {
        await this.processVideoFolder(folder);
        this.dataLake.metadata.processedVideos++;
        
        if (this.dataLake.metadata.processedVideos % 10 === 0) {
          console.log(`Processed ${this.dataLake.metadata.processedVideos}/${videoFolders.length} videos`);
        }
      }
      
      // Build search indices
      this.buildSearchIndices();
      
      // Save data lake
      this.saveDataLake();
      
      console.log('Data indexing completed!');
      this.printSummary();
      
    } catch (error) {
      console.error('Error processing videos:', error);
      throw error;
    }
  }

  /**
   * Get all video folders
   */
  getVideoFolders() {
    const items = fs.readdirSync(this.videoDataPath);
    return items
      .filter(item => {
        const fullPath = path.join(this.videoDataPath, item);
        return fs.statSync(fullPath).isDirectory() && !item.startsWith('.');
      })
      .map(item => path.join(this.videoDataPath, item));
  }

  /**
   * Process individual video folder
   */
  async processVideoFolder(folderPath) {
    const folderName = path.basename(folderPath);
    
    try {
      // Read files
      const metadata = this.readMetadata(folderPath);
      const transcript = this.readTranscript(folderPath);
      
      if (!transcript) {
        console.warn(`No transcript found for: ${folderName}`);
        return;
      }
      
      // Extract book passages
      const bookPassages = this.extractBookPassages(transcript, metadata, folderName);
      this.dataLake.bookPassages.push(...bookPassages);
      
      // Extract entities
      this.extractEntities(transcript, metadata, folderName);
      
      // Extract connections
      this.extractConnections(transcript, metadata, folderName);
      
    } catch (error) {
      console.error(`Error processing folder ${folderName}:`, error);
    }
  }

  /**
   * Read metadata file
   */
  readMetadata(folderPath) {
    const metadataPath = path.join(folderPath, 'metadata.json');
    try {
      if (fs.existsSync(metadataPath)) {
        return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
      }
    } catch (error) {
      console.warn(`Error reading metadata for ${folderPath}:`, error);
    }
    return {};
  }

  /**
   * Read transcript file
   */
  readTranscript(folderPath) {
    const transcriptPath = path.join(folderPath, 'transcript.txt');
    try {
      if (fs.existsSync(transcriptPath)) {
        return fs.readFileSync(transcriptPath, 'utf8');
      }
    } catch (error) {
      console.warn(`Error reading transcript for ${folderPath}:`, error);
    }
    return null;
  }

  /**
   * Extract book passages and quotes
   */
  extractBookPassages(transcript, metadata, folderName) {
    const passages = [];
    const lines = transcript.split('\n');
    
    // Look for timestamped content
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const timestampMatch = line.match(/\[(\d{2}:\d{2}(?::\d{2})?)\]/);
      
      if (timestampMatch) {
        const timestamp = timestampMatch[1];
        const content = line.replace(/\[\d{2}:\d{2}(?::\d{2})?\]/, '').trim();
        
        // Check for book patterns
        for (const pattern of this.bookPatterns) {
          const matches = content.match(pattern);
          if (matches) {
            // Look ahead for more context
            const contextLines = lines.slice(i, Math.min(i + 5, lines.length));
            const context = contextLines.join(' ').replace(/\[\d{2}:\d{2}(?::\d{2})?\]/g, '');
            
            passages.push({
              id: `${folderName}_${timestamp}_${passages.length}`,
              folderName,
              timestamp,
              content,
              context: context.substring(0, 500),
              patternMatched: pattern.source,
              metadata: {
                title: metadata.title || 'Unknown',
                videoId: metadata.video_id || '',
                channel: metadata.channel || '',
                url: metadata.url || ''
              },
              extracted: new Date().toISOString(),
              isJustKidsRelated: this.isJustKidsRelated(context),
              bookMentions: this.extractBookTitles(context),
              quotes: this.extractQuotes(context)
            });
          }
        }
        
        // Special handling for "Just Kids" mentions
        if (content.toLowerCase().includes('just kids')) {
          passages.push({
            id: `${folderName}_justkids_${timestamp}`,
            folderName,
            timestamp,
            content,
            context: this.getExpandedContext(lines, i, 3),
            type: 'just_kids_mention',
            metadata: {
              title: metadata.title || 'Unknown',
              videoId: metadata.video_id || '',
              channel: metadata.channel || '',
              url: metadata.url || ''
            },
            extracted: new Date().toISOString(),
            isJustKidsRelated: true
          });
        }
      }
    }
    
    return passages;
  }

  /**
   * Check if content is related to "Just Kids"
   */
  isJustKidsRelated(text) {
    const justKidsKeywords = [
      'just kids', 'patti smith', 'robert mapplethorpe', 'chelsea hotel',
      'poetry', 'photographer', 'artist', 'memoir'
    ];
    
    const lowerText = text.toLowerCase();
    return justKidsKeywords.some(keyword => lowerText.includes(keyword));
  }

  /**
   * Extract book titles from text
   */
  extractBookTitles(text) {
    const titles = [];
    const quotePattern = /"([^"]+)"/g;
    let match;
    
    while ((match = quotePattern.exec(text)) !== null) {
      const title = match[1];
      if (this.looksLikeBookTitle(title)) {
        titles.push(title);
      }
    }
    
    return titles;
  }

  /**
   * Check if text looks like a book title
   */
  looksLikeBookTitle(text) {
    // Heuristics for book titles
    return text.length > 3 && 
           text.length < 100 &&
           !/^\d+$/.test(text) &&
           !text.includes('@') &&
           !text.includes('http');
  }

  /**
   * Extract quotes from text
   */
  extractQuotes(text) {
    const quotes = [];
    const patterns = [
      /"([^"]{20,})"/g,
      /'([^']{20,})'/g
    ];
    
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        quotes.push(match[1]);
      }
    }
    
    return quotes;
  }

  /**
   * Get expanded context around a line
   */
  getExpandedContext(lines, centerIndex, radius) {
    const start = Math.max(0, centerIndex - radius);
    const end = Math.min(lines.length, centerIndex + radius + 1);
    return lines.slice(start, end)
      .join(' ')
      .replace(/\[\d{2}:\d{2}(?::\d{2})?\]/g, '')
      .trim();
  }

  /**
   * Extract entities (people, places, books, etc.)
   */
  extractEntities(transcript, metadata, folderName) {
    for (const [entityType, patterns] of Object.entries(this.entityPatterns)) {
      for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(transcript)) !== null) {
          const entity = match[1] || match[0];
          const cleanEntity = entity.trim();
          
          if (!this.dataLake.entities[entityType][cleanEntity]) {
            this.dataLake.entities[entityType][cleanEntity] = {
              name: cleanEntity,
              mentions: [],
              totalMentions: 0
            };
          }
          
          this.dataLake.entities[entityType][cleanEntity].mentions.push({
            folderName,
            title: metadata.title || 'Unknown',
            context: this.getContextAroundMatch(transcript, match.index, 100)
          });
          
          this.dataLake.entities[entityType][cleanEntity].totalMentions++;
        }
      }
    }
  }

  /**
   * Get context around a match
   */
  getContextAroundMatch(text, index, radius) {
    const start = Math.max(0, index - radius);
    const end = Math.min(text.length, index + radius);
    return text.substring(start, end).replace(/\s+/g, ' ').trim();
  }

  /**
   * Extract connections between entities
   */
  extractConnections(transcript, metadata, folderName) {
    for (const pattern of this.connectionPatterns) {
      let match;
      while ((match = pattern.exec(transcript)) !== null) {
        const entity1 = match[1]?.trim();
        const entity2 = match[2]?.trim();
        
        if (entity1 && entity2 && entity1 !== entity2) {
          this.dataLake.connections.push({
            from: entity1,
            to: entity2,
            relationship: match[0],
            source: {
              folderName,
              title: metadata.title || 'Unknown',
              context: this.getContextAroundMatch(transcript, match.index, 200)
            },
            extracted: new Date().toISOString()
          });
        }
      }
    }
  }

  /**
   * Build search indices for fast lookup
   */
  buildSearchIndices() {
    console.log('Building search indices...');
    
    // Index by book titles
    for (const passage of this.dataLake.bookPassages) {
      for (const bookTitle of passage.bookMentions || []) {
        if (!this.dataLake.searchIndex[bookTitle.toLowerCase()]) {
          this.dataLake.searchIndex[bookTitle.toLowerCase()] = [];
        }
        this.dataLake.searchIndex[bookTitle.toLowerCase()].push(passage.id);
      }
      
      // Index by timestamp
      if (passage.timestamp) {
        if (!this.dataLake.timestampIndex[passage.timestamp]) {
          this.dataLake.timestampIndex[passage.timestamp] = [];
        }
        this.dataLake.timestampIndex[passage.timestamp].push(passage.id);
      }
    }
    
    // Index entities
    for (const [entityType, entities] of Object.entries(this.dataLake.entities)) {
      for (const entityName of Object.keys(entities)) {
        const key = `${entityType}:${entityName.toLowerCase()}`;
        if (!this.dataLake.searchIndex[key]) {
          this.dataLake.searchIndex[key] = [];
        }
        this.dataLake.searchIndex[key] = entities[entityName].mentions.map(m => m.folderName);
      }
    }
  }

  /**
   * Save data lake to JSON file
   */
  saveDataLake() {
    console.log(`Saving data lake to: ${this.outputPath}`);
    
    // Ensure directory exists
    const dir = path.dirname(this.outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Save with pretty formatting
    fs.writeFileSync(this.outputPath, JSON.stringify(this.dataLake, null, 2));
    
    // Also save a compressed version
    const compressedPath = this.outputPath.replace('.json', '.min.json');
    fs.writeFileSync(compressedPath, JSON.stringify(this.dataLake));
  }

  /**
   * Print summary of extracted data
   */
  printSummary() {
    console.log('\n=== DATA LAKE SUMMARY ===');
    console.log(`Total Videos Processed: ${this.dataLake.metadata.processedVideos}`);
    console.log(`Book Passages Extracted: ${this.dataLake.bookPassages.length}`);
    console.log(`Just Kids Related Passages: ${this.dataLake.bookPassages.filter(p => p.isJustKidsRelated).length}`);
    
    console.log('\nEntity Counts:');
    for (const [entityType, entities] of Object.entries(this.dataLake.entities)) {
      console.log(`  ${entityType}: ${Object.keys(entities).length}`);
    }
    
    console.log(`\nConnections Found: ${this.dataLake.connections.length}`);
    console.log(`Search Index Keys: ${Object.keys(this.dataLake.searchIndex).length}`);
    
    // Top mentioned books
    const bookMentions = {};
    for (const passage of this.dataLake.bookPassages) {
      for (const book of passage.bookMentions || []) {
        bookMentions[book] = (bookMentions[book] || 0) + 1;
      }
    }
    
    console.log('\nTop Mentioned Books:');
    Object.entries(bookMentions)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .forEach(([book, count]) => {
        console.log(`  ${book}: ${count} mentions`);
      });
      
    console.log(`\nData Lake saved to: ${this.outputPath}`);
  }
}

// Main execution
if (require.main === module) {
  const videoDataPath = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/data/videos';
  const outputPath = '/Users/j.d.heilprin/Desktop/my-claude/unified-media-platform/data/data-lake.json';
  
  const indexer = new DataIndexer(videoDataPath, outputPath);
  
  indexer.processAllVideos().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = DataIndexer;