#!/usr/bin/env node

import { 
  findOrCreateEntity, 
  createMediaItem, 
  createEntityMention,
  query 
} from '../lib/db';
import fs from 'fs';
import path from 'path';

// Import the Merle Haggard analysis data
const merleDataPath = '/Users/j.d.heilprin/Desktop/my-claude/united-tribes-fresh/client/src/data/authentic-merle-analysis.ts';
const merleContent = fs.readFileSync(merleDataPath, 'utf8');

// Extract entity data using regex (since we can't import TypeScript directly)
const entityMatches = merleContent.matchAll(/entity:\s*{([^}]+)}/g);
const merleEntities: any[] = [];

for (const match of entityMatches) {
  try {
    // Parse the entity object
    const entityStr = match[1];
    const name = entityStr.match(/name:\s*["']([^"']+)["']/)?.[1];
    const category = entityStr.match(/category:\s*["']([^"']+)["']/)?.[1];
    const importance = entityStr.match(/importance:\s*(\d+)/)?.[1];
    
    if (name) {
      // Fix category format (replace spaces with underscores)
      const fixedCategory = (category || 'other').replace(/ /g, '_');
      merleEntities.push({
        name,
        category: fixedCategory,
        importance: parseInt(importance || '50')
      });
    }
  } catch (e) {
    console.error('Error parsing entity:', e);
  }
}

console.log(`Found ${merleEntities.length} entities in Merle Haggard data`);

// Helper function to map categories to entity types
function categoryToType(category: string): string {
  const typeMap: Record<string, string> = {
    'musician': 'person',
    'journalist': 'person',
    'person': 'person',
    'place': 'place',
    'location': 'place',
    'venue': 'place',
    'music': 'work',
    'album': 'work',
    'song': 'work',
    'music_festival': 'event',
    'organization': 'organization',
    'entertainment': 'organization',
    'technology': 'other',
    'historical': 'event',
    'transportation': 'other'
  };
  
  return typeMap[category] || 'other';
}

async function migrateMerleHaggardEntities() {
  console.log('\n=== Migrating Merle Haggard Entities ===');
  
  try {
    // Create the media item for Merle Haggard audiobook
    const mediaItemId = await createMediaItem(
      'merle_haggard_podcast',
      'merle-haggard-fresh-air',
      'Merle Haggard: My House of Memories',
      'Merle Haggard',
      'Fresh Air NPR',
      '4.6 hours',
      'http://localhost:3000/chapters',
      {
        wordCount: 43263,
        chapters: 18,
        year: 1995
      }
    );
    
    console.log(`Created media item: ${mediaItemId}`);
    
    // Process each entity
    for (const entity of merleEntities) {
      const entityId = await findOrCreateEntity(
        entity.name,
        categoryToType(entity.category),
        entity.category,
        `Entity from Merle Haggard's autobiography`
      );
      
      // Create entity mention
      await createEntityMention(
        entityId,
        mediaItemId,
        1, // We'll update this with actual counts later
        null,
        [`Mentioned in Merle Haggard's "My House of Memories"`]
      );
      
      console.log(`✓ Migrated: ${entity.name} (${entity.category})`);
    }
    
    console.log(`\n✅ Successfully migrated ${merleEntities.length} Merle Haggard entities`);
    
  } catch (error) {
    console.error('Error migrating Merle Haggard entities:', error);
  }
}

async function migratePattiSmithEntities() {
  console.log('\n=== Migrating Patti Smith Entities ===');
  
  try {
    // Create the media item for Patti Smith book
    const mediaItemId = await createMediaItem(
      'patti_smith_book',
      'just-kids',
      'Just Kids',
      'Patti Smith',
      null,
      null,
      'http://localhost:3002/patti-smith',
      {
        pages: 304,
        chapters: 19,
        wordCount: 79435,
        year: 2010
      }
    );
    
    // Sample entities from Patti Smith's Just Kids
    const pattiEntities = [
      { name: 'Patti Smith', type: 'person', category: 'musician' },
      { name: 'Robert Mapplethorpe', type: 'person', category: 'photographer' },
      { name: 'Sam Shepard', type: 'person', category: 'writer' },
      { name: 'Allen Ginsberg', type: 'person', category: 'writer' },
      { name: 'William S. Burroughs', type: 'person', category: 'writer' },
      { name: 'Bob Dylan', type: 'person', category: 'musician' },
      { name: 'Jimi Hendrix', type: 'person', category: 'musician' },
      { name: 'Janis Joplin', type: 'person', category: 'musician' },
      { name: 'Andy Warhol', type: 'person', category: 'artist' },
      { name: 'Lou Reed', type: 'person', category: 'musician' },
      { name: 'John Coltrane', type: 'person', category: 'musician' },
      { name: 'Arthur Rimbaud', type: 'person', category: 'writer' },
      { name: 'Jean Genet', type: 'person', category: 'writer' },
      { name: 'Hotel Chelsea', type: 'place', category: 'venue' },
      { name: "Max's Kansas City", type: 'place', category: 'venue' },
      { name: 'CBGB', type: 'place', category: 'venue' },
      { name: 'Brooklyn', type: 'place', category: 'location' },
      { name: 'Manhattan', type: 'place', category: 'location' },
      { name: 'Greenwich Village', type: 'place', category: 'location' },
      { name: 'East Village', type: 'place', category: 'location' },
      { name: 'Horses', type: 'work', category: 'album' },
      { name: 'Just Kids', type: 'work', category: 'music' },
      { name: 'Because the Night', type: 'work', category: 'song' }
    ];
    
    for (const entity of pattiEntities) {
      const entityId = await findOrCreateEntity(
        entity.name,
        entity.type,
        entity.category,
        `Entity from Patti Smith's "Just Kids"`
      );
      
      await createEntityMention(
        entityId,
        mediaItemId,
        1,
        null,
        [`Mentioned in Patti Smith's "Just Kids"`]
      );
      
      console.log(`✓ Migrated: ${entity.name} (${entity.type})`);
    }
    
    console.log(`\n✅ Successfully migrated ${pattiEntities.length} Patti Smith entities`);
    
  } catch (error) {
    console.error('Error migrating Patti Smith entities:', error);
  }
}

async function migrateYouTubeEntities() {
  console.log('\n=== Migrating YouTube Video Entities ===');
  
  try {
    // Get list of video folders
    const videosPath = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/data/videos';
    const videoFolders = fs.readdirSync(videosPath)
      .filter(f => f !== 'index.json' && fs.statSync(path.join(videosPath, f)).isDirectory())
      .slice(0, 10); // Start with first 10 videos for testing
    
    console.log(`Processing ${videoFolders.length} YouTube videos...`);
    
    for (const folder of videoFolders) {
      const metadataPath = path.join(videosPath, folder, 'metadata.json');
      
      if (fs.existsSync(metadataPath)) {
        const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
        
        // Create media item
        const mediaItemId = await createMediaItem(
          'youtube_video',
          folder,
          metadata.title || folder,
          metadata.channel || null,
          metadata.channel || null,
          metadata.duration || null,
          metadata.url || null,
          metadata
        );
        
        // Extract entities from title (simple extraction)
        const titleEntities = extractEntitiesFromTitle(metadata.title || folder);
        
        for (const entity of titleEntities) {
          const entityId = await findOrCreateEntity(
            entity.name,
            entity.type,
            entity.category
          );
          
          await createEntityMention(
            entityId,
            mediaItemId,
            1
          );
        }
        
        console.log(`✓ Processed video: ${metadata.title || folder}`);
      }
    }
    
    console.log(`\n✅ Successfully migrated entities from ${videoFolders.length} YouTube videos`);
    
  } catch (error) {
    console.error('Error migrating YouTube entities:', error);
  }
}

function extractEntitiesFromTitle(title: string): any[] {
  const entities = [];
  
  // Known artists/people
  const knownPeople = [
    'Beatles', 'Bob Dylan', 'John Lennon', 'Paul McCartney', 
    'Johnny Cash', 'Janis Joplin', 'Lou Reed', 'Tina Turner',
    'Amy Winehouse', 'Charlie Parker', 'Tupac', 'Timbaland',
    'Questlove', 'Patti Smith', 'Robert Mapplethorpe'
  ];
  
  for (const person of knownPeople) {
    if (title.toLowerCase().includes(person.toLowerCase())) {
      entities.push({
        name: person,
        type: 'person',
        category: 'musician'
      });
    }
  }
  
  return entities;
}

async function runMigration() {
  console.log('Starting Unified Data Lake Migration...\n');
  
  try {
    // Clear existing data (optional - comment out if you want to preserve)
    console.log('Clearing existing data...');
    await query('TRUNCATE entities, media_items, entity_mentions, entity_relationships, themes, entity_themes CASCADE');
    
    // Run migrations
    await migrateMerleHaggardEntities();
    await migratePattiSmithEntities();
    await migrateYouTubeEntities();
    
    // Show statistics
    const stats = await query(`
      SELECT 
        (SELECT COUNT(*) FROM entities) as total_entities,
        (SELECT COUNT(*) FROM media_items) as total_media,
        (SELECT COUNT(*) FROM entity_mentions) as total_mentions,
        (SELECT COUNT(*) FROM cross_media_entities) as cross_media_entities
    `);
    
    console.log('\n=== Migration Complete ===');
    console.log('Statistics:');
    console.log(`- Total Entities: ${stats.rows[0].total_entities}`);
    console.log(`- Total Media Items: ${stats.rows[0].total_media}`);
    console.log(`- Total Mentions: ${stats.rows[0].total_mentions}`);
    console.log(`- Cross-Media Entities: ${stats.rows[0].cross_media_entities}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
runMigration();