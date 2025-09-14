#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Data Lake Explorer
 * Tool to explore and analyze the generated data lake
 */

class DataLakeExplorer {
  constructor(dataLakePath) {
    this.dataLakePath = dataLakePath;
    this.dataLake = JSON.parse(fs.readFileSync(dataLakePath, 'utf8'));
  }

  /**
   * Show summary statistics
   */
  showSummary() {
    console.log('=== DATA LAKE SUMMARY ===');
    console.log(`Created: ${this.dataLake.metadata.createdAt}`);
    console.log(`Videos Processed: ${this.dataLake.metadata.processedVideos}`);
    console.log(`Total Book Passages: ${this.dataLake.bookPassages.length}`);
    console.log(`Just Kids Related: ${this.dataLake.bookPassages.filter(p => p.isJustKidsRelated).length}`);
    console.log(`Total Connections: ${this.dataLake.connections.length}`);
    
    console.log('\nEntity Counts:');
    Object.entries(this.dataLake.entities).forEach(([type, entities]) => {
      console.log(`  ${type}: ${Object.keys(entities).length}`);
    });
  }

  /**
   * Show Just Kids related content
   */
  showJustKidsContent() {
    console.log('\n=== JUST KIDS RELATED CONTENT ===');
    
    const justKidsPassages = this.dataLake.bookPassages.filter(p => p.isJustKidsRelated);
    
    console.log(`\nFound ${justKidsPassages.length} Just Kids related passages:\n`);
    
    justKidsPassages.slice(0, 10).forEach((passage, index) => {
      console.log(`${index + 1}. [${passage.timestamp}] ${passage.metadata.title}`);
      console.log(`   Content: ${passage.content}`);
      console.log(`   Context: ${passage.context.substring(0, 150)}...`);
      console.log(`   Video: ${passage.metadata.url}`);
      console.log('');
    });
  }

  /**
   * Show top mentioned people
   */
  showTopPeople(limit = 10) {
    console.log(`\n=== TOP ${limit} MENTIONED PEOPLE ===`);
    
    const people = Object.entries(this.dataLake.entities.people)
      .sort(([,a], [,b]) => b.totalMentions - a.totalMentions)
      .slice(0, limit);
    
    people.forEach(([name, data]) => {
      console.log(`${name}: ${data.totalMentions} mentions`);
    });
  }

  /**
   * Show book-related passages
   */
  showBookPassages(limit = 15) {
    console.log(`\n=== BOOK PASSAGES (Top ${limit}) ===`);
    
    this.dataLake.bookPassages
      .slice(0, limit)
      .forEach((passage, index) => {
        console.log(`\n${index + 1}. [${passage.timestamp}] ${passage.folderName}`);
        console.log(`   Title: ${passage.metadata.title}`);
        console.log(`   Content: ${passage.content}`);
        console.log(`   Pattern: ${passage.patternMatched}`);
        if (passage.bookMentions && passage.bookMentions.length > 0) {
          console.log(`   Books: ${passage.bookMentions.join(', ')}`);
        }
        if (passage.quotes && passage.quotes.length > 0) {
          console.log(`   Quotes: ${passage.quotes.slice(0, 2).join(' | ')}`);
        }
      });
  }

  /**
   * Show connections involving specific entity
   */
  showConnections(entityName = null, limit = 10) {
    console.log(`\n=== CONNECTIONS ${entityName ? `involving "${entityName}"` : `(Top ${limit})`} ===`);
    
    let connections = this.dataLake.connections;
    
    if (entityName) {
      connections = connections.filter(conn => 
        conn.from.toLowerCase().includes(entityName.toLowerCase()) ||
        conn.to.toLowerCase().includes(entityName.toLowerCase())
      );
    }
    
    connections.slice(0, limit).forEach((conn, index) => {
      console.log(`\n${index + 1}. ${conn.from} → ${conn.to}`);
      console.log(`   Relationship: ${conn.relationship}`);
      console.log(`   Source: ${conn.source.title}`);
      console.log(`   Context: ${conn.source.context.substring(0, 150)}...`);
    });
  }

  /**
   * Search for specific terms
   */
  search(term) {
    console.log(`\n=== SEARCH RESULTS for "${term}" ===`);
    
    const results = [];
    
    // Search in book passages
    this.dataLake.bookPassages.forEach(passage => {
      if (passage.content.toLowerCase().includes(term.toLowerCase()) ||
          passage.context.toLowerCase().includes(term.toLowerCase()) ||
          (passage.bookMentions && passage.bookMentions.some(book => 
            book.toLowerCase().includes(term.toLowerCase())))) {
        results.push({
          type: 'book_passage',
          data: passage
        });
      }
    });
    
    // Search in entities
    Object.entries(this.dataLake.entities).forEach(([type, entities]) => {
      Object.entries(entities).forEach(([name, data]) => {
        if (name.toLowerCase().includes(term.toLowerCase())) {
          results.push({
            type: `entity_${type}`,
            data: { name, ...data }
          });
        }
      });
    });
    
    console.log(`Found ${results.length} results:\n`);
    
    results.slice(0, 15).forEach((result, index) => {
      console.log(`${index + 1}. [${result.type}] ${result.data.name || result.data.folderName}`);
      if (result.type === 'book_passage') {
        console.log(`   Content: ${result.data.content}`);
        console.log(`   Video: ${result.data.metadata.title}`);
      } else {
        console.log(`   Mentions: ${result.data.totalMentions || 'N/A'}`);
      }
      console.log('');
    });
  }

  /**
   * Show videos with most book content
   */
  showTopBookVideos(limit = 10) {
    console.log(`\n=== TOP ${limit} VIDEOS WITH BOOK CONTENT ===`);
    
    const videoStats = {};
    
    this.dataLake.bookPassages.forEach(passage => {
      const key = passage.folderName;
      if (!videoStats[key]) {
        videoStats[key] = {
          title: passage.metadata.title,
          count: 0,
          justKidsCount: 0
        };
      }
      videoStats[key].count++;
      if (passage.isJustKidsRelated) {
        videoStats[key].justKidsCount++;
      }
    });
    
    const sortedVideos = Object.entries(videoStats)
      .sort(([,a], [,b]) => b.count - a.count)
      .slice(0, limit);
    
    sortedVideos.forEach(([folder, stats]) => {
      console.log(`${stats.title}`);
      console.log(`  Book passages: ${stats.count} | Just Kids related: ${stats.justKidsCount}`);
      console.log(`  Folder: ${folder}`);
      console.log('');
    });
  }
}

// Command line interface
if (require.main === module) {
  const dataLakePath = '/Users/j.d.heilprin/Desktop/my-claude/unified-media-platform/data/data-lake.json';
  const explorer = new DataLakeExplorer(dataLakePath);
  
  const command = process.argv[2];
  const arg = process.argv[3];
  
  switch (command) {
    case 'summary':
      explorer.showSummary();
      break;
    case 'justkids':
      explorer.showJustKidsContent();
      break;
    case 'people':
      explorer.showTopPeople(parseInt(arg) || 10);
      break;
    case 'books':
      explorer.showBookPassages(parseInt(arg) || 15);
      break;
    case 'connections':
      explorer.showConnections(arg, 10);
      break;
    case 'search':
      if (!arg) {
        console.log('Usage: node explore-data-lake.js search <term>');
        process.exit(1);
      }
      explorer.search(arg);
      break;
    case 'topvideos':
      explorer.showTopBookVideos(parseInt(arg) || 10);
      break;
    default:
      console.log('Usage: node explore-data-lake.js <command> [arg]');
      console.log('Commands:');
      console.log('  summary          - Show overall statistics');
      console.log('  justkids         - Show Just Kids related content');
      console.log('  people [limit]   - Show top mentioned people');
      console.log('  books [limit]    - Show book passages');
      console.log('  connections [entity] - Show connections');
      console.log('  search <term>    - Search for term');
      console.log('  topvideos [limit] - Show videos with most book content');
  }
}

module.exports = DataLakeExplorer;