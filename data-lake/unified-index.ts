// Unified Data Lake Index
// This creates a searchable index across all three platforms

export interface UnifiedEntity {
  id: string;
  name: string;
  type: 'person' | 'place' | 'book' | 'music' | 'concept';
  appearances: {
    platform: 'patti-smith' | 'merle-haggard' | 'youtube';
    location: string; // page number, timestamp, or video ID
    context: string;
    relevance: number;
  }[];
  metadata?: {
    description?: string;
    dates?: string[];
    relatedEntities?: string[];
  };
}

export interface UnifiedTheme {
  id: string;
  theme: string;
  keywords: string[];
  occurrences: {
    platform: 'patti-smith' | 'merle-haggard' | 'youtube';
    frequency: number;
    examples: string[];
  }[];
}

export interface CrossPlatformConnection {
  id: string;
  entities: string[]; // Entity IDs that appear across platforms
  commonThemes: string[];
  relationshipType: 'contemporary' | 'influence' | 'genre' | 'location' | 'era';
  strength: number; // 0-1 score
  description: string;
}

// Example unified entities that appear across platforms
export const unifiedEntities: UnifiedEntity[] = [
  {
    id: 'bob-dylan',
    name: 'Bob Dylan',
    type: 'person',
    appearances: [
      {
        platform: 'patti-smith',
        location: 'Pages 45, 78, 123, 201',
        context: 'Musical influence and Greenwich Village contemporary',
        relevance: 0.9
      },
      {
        platform: 'merle-haggard',
        location: 'Chapter 8, 14',
        context: 'Fellow musician and songwriter',
        relevance: 0.7
      },
      {
        platform: 'youtube',
        location: 'bob_dylan_no_direction_home, bob_dylan_dont_look_back',
        context: 'Documentary subject',
        relevance: 1.0
      }
    ],
    metadata: {
      description: 'American singer-songwriter, poet, and cultural icon',
      dates: ['1941-present'],
      relatedEntities: ['joan-baez', 'the-band', 'johnny-cash']
    }
  },
  {
    id: 'johnny-cash',
    name: 'Johnny Cash',
    type: 'person',
    appearances: [
      {
        platform: 'merle-haggard',
        location: 'Chapters 3, 7, 12, 15',
        context: 'Friend, mentor, and collaborator',
        relevance: 1.0
      },
      {
        platform: 'youtube',
        location: 'johnny_cash_on_the_gospel, merle_haggard_on_watching_johnny_cash',
        context: 'Subject and contemporary',
        relevance: 0.9
      },
      {
        platform: 'patti-smith',
        location: 'Page 167',
        context: 'Musical influence',
        relevance: 0.5
      }
    ]
  },
  {
    id: 'new-york-city',
    name: 'New York City',
    type: 'place',
    appearances: [
      {
        platform: 'patti-smith',
        location: 'Throughout - primary setting',
        context: 'Chelsea Hotel, CBGB, Greenwich Village',
        relevance: 1.0
      },
      {
        platform: 'youtube',
        location: 'Multiple videos about NYC music scene',
        context: 'Documentary setting',
        relevance: 0.8
      },
      {
        platform: 'merle-haggard',
        location: 'Chapter 11',
        context: 'Touring and recording',
        relevance: 0.4
      }
    ]
  }
];

// Common themes across platforms
export const unifiedThemes: UnifiedTheme[] = [
  {
    id: 'american-music-1960s-70s',
    theme: 'American Music Evolution 1960s-1970s',
    keywords: ['folk', 'rock', 'country', 'protest', 'counterculture'],
    occurrences: [
      {
        platform: 'patti-smith',
        frequency: 85,
        examples: ['CBGB scene', 'punk origins', 'poetry and rock']
      },
      {
        platform: 'merle-haggard',
        frequency: 92,
        examples: ['Bakersfield sound', 'outlaw country', 'working class themes']
      },
      {
        platform: 'youtube',
        frequency: 156,
        examples: ['documentary coverage', 'artist interviews', 'concert footage']
      }
    ]
  },
  {
    id: 'artistic-struggle',
    theme: 'Artistic Struggle and Success',
    keywords: ['poverty', 'breakthrough', 'fame', 'creativity', 'sacrifice'],
    occurrences: [
      {
        platform: 'patti-smith',
        frequency: 67,
        examples: ['poverty in NYC', 'artistic dedication', 'breakthrough with Horses']
      },
      {
        platform: 'merle-haggard',
        frequency: 54,
        examples: ['prison to fame', 'working class roots', 'commercial success']
      },
      {
        platform: 'youtube',
        frequency: 89,
        examples: ['artist origin stories', 'behind the music', 'struggle narratives']
      }
    ]
  }
];

// Cross-platform connections
export const crossPlatformConnections: CrossPlatformConnection[] = [
  {
    id: 'greenwich-village-bakersfield',
    entities: ['bob-dylan', 'johnny-cash', 'willie-nelson'],
    commonThemes: ['authenticity', 'rebellion', 'social-commentary'],
    relationshipType: 'contemporary',
    strength: 0.75,
    description: 'The Greenwich Village folk scene and Bakersfield country movement both represented authentic, anti-establishment music in the 1960s-70s'
  },
  {
    id: 'cbgb-grand-ole-opry',
    entities: ['patti-smith', 'merle-haggard'],
    commonThemes: ['venue-importance', 'scene-building', 'cultural-impact'],
    relationshipType: 'genre',
    strength: 0.6,
    description: 'Iconic venues that defined their respective genres and launched careers'
  }
];

// Function to search across unified data
export function searchUnifiedData(query: string) {
  const results = {
    entities: [] as UnifiedEntity[],
    themes: [] as UnifiedTheme[],
    connections: [] as CrossPlatformConnection[]
  };

  const lowerQuery = query.toLowerCase();

  // Search entities
  results.entities = unifiedEntities.filter(entity => 
    entity.name.toLowerCase().includes(lowerQuery) ||
    entity.metadata?.description?.toLowerCase().includes(lowerQuery)
  );

  // Search themes
  results.themes = unifiedThemes.filter(theme =>
    theme.theme.toLowerCase().includes(lowerQuery) ||
    theme.keywords.some(k => k.includes(lowerQuery))
  );

  // Search connections
  results.connections = crossPlatformConnections.filter(conn =>
    conn.description.toLowerCase().includes(lowerQuery) ||
    conn.commonThemes.some(t => t.includes(lowerQuery))
  );

  return results;
}

// Function to find connections between entities
export function findEntityConnections(entityId: string) {
  const entity = unifiedEntities.find(e => e.id === entityId);
  if (!entity) return null;

  const connections = {
    directConnections: [] as UnifiedEntity[],
    thematicConnections: [] as UnifiedTheme[],
    crossPlatformLinks: [] as CrossPlatformConnection[]
  };

  // Find other entities that appear in same contexts
  entity.appearances.forEach(appearance => {
    unifiedEntities.forEach(otherEntity => {
      if (otherEntity.id !== entityId) {
        const hasOverlap = otherEntity.appearances.some(
          a => a.platform === appearance.platform
        );
        if (hasOverlap && !connections.directConnections.includes(otherEntity)) {
          connections.directConnections.push(otherEntity);
        }
      }
    });
  });

  // Find relevant themes
  connections.thematicConnections = unifiedThemes.filter(theme =>
    theme.occurrences.some(occ => 
      entity.appearances.some(app => app.platform === occ.platform)
    )
  );

  // Find cross-platform connections
  connections.crossPlatformLinks = crossPlatformConnections.filter(conn =>
    conn.entities.includes(entityId)
  );

  return connections;
}