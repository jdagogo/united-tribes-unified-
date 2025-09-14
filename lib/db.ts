import { Pool } from 'pg';

// Database connection configuration
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'unified_media_platform',
  user: process.env.DB_USER || process.env.USER,
  password: process.env.DB_PASSWORD || '',
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test the connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Helper function to execute queries
export async function query(text: string, params?: any[]) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Query executed', { text: text.substring(0, 50), duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

// Transaction helper
export async function transaction<T>(
  callback: (client: any) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Entity-specific functions
export async function findOrCreateEntity(
  name: string,
  type: string,
  category?: string,
  description?: string
): Promise<string> {
  const findQuery = `
    SELECT id FROM entities 
    WHERE LOWER(name) = LOWER($1) AND type = $2
    LIMIT 1
  `;
  
  const existing = await query(findQuery, [name, type]);
  
  if (existing.rows.length > 0) {
    return existing.rows[0].id;
  }
  
  const insertQuery = `
    INSERT INTO entities (name, type, category, description)
    VALUES ($1, $2, $3, $4)
    RETURNING id
  `;
  
  const result = await query(insertQuery, [name, type, category, description]);
  return result.rows[0].id;
}

export async function createMediaItem(
  source: string,
  sourceId: string,
  title: string,
  author?: string,
  channel?: string,
  duration?: string,
  url?: string,
  metadata?: any
): Promise<string> {
  const insertQuery = `
    INSERT INTO media_items (source, source_id, title, author, channel, duration, url, metadata)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (source, source_id) 
    DO UPDATE SET 
      title = EXCLUDED.title,
      metadata = EXCLUDED.metadata
    RETURNING id
  `;
  
  const result = await query(insertQuery, [
    source,
    sourceId,
    title,
    author,
    channel,
    duration,
    url,
    JSON.stringify(metadata || {})
  ]);
  
  return result.rows[0].id;
}

export async function createEntityMention(
  entityId: string,
  mediaItemId: string,
  mentionCount: number = 1,
  firstMentionPosition?: string,
  contextSnippets?: string[],
  timestamps?: any[],
  metadata?: any
): Promise<void> {
  const insertQuery = `
    INSERT INTO entity_mentions 
    (entity_id, media_item_id, mention_count, first_mention_position, context_snippets, timestamps, metadata)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT ON CONSTRAINT entity_mentions_entity_id_media_item_id_key
    DO UPDATE SET 
      mention_count = entity_mentions.mention_count + EXCLUDED.mention_count,
      context_snippets = entity_mentions.context_snippets || EXCLUDED.context_snippets,
      timestamps = entity_mentions.timestamps || EXCLUDED.timestamps
  `;
  
  await query(insertQuery, [
    entityId,
    mediaItemId,
    mentionCount,
    firstMentionPosition,
    JSON.stringify(contextSnippets || []),
    JSON.stringify(timestamps || []),
    JSON.stringify(metadata || {})
  ]);
}

export async function searchEntities(searchTerm: string, limit: number = 20) {
  const searchQuery = `
    SELECT 
      e.*,
      ts_rank(e.search_vector, plainto_tsquery('english', $1)) as rank,
      COUNT(DISTINCT em.media_item_id) as media_count,
      ARRAY_AGG(DISTINCT mi.source) as sources
    FROM entities e
    LEFT JOIN entity_mentions em ON e.id = em.entity_id
    LEFT JOIN media_items mi ON em.media_item_id = mi.id
    WHERE e.search_vector @@ plainto_tsquery('english', $1)
       OR e.name ILIKE $2
    GROUP BY e.id
    ORDER BY rank DESC, media_count DESC
    LIMIT $3
  `;
  
  const result = await query(searchQuery, [searchTerm, `%${searchTerm}%`, limit]);
  return result.rows;
}

export async function getCrossMediaEntities() {
  const crossMediaQuery = `
    SELECT * FROM cross_media_entities
    ORDER BY source_count DESC, name
  `;
  
  const result = await query(crossMediaQuery);
  return result.rows;
}

export async function getEntityConnections(entityId: string) {
  const connectionsQuery = `
    SELECT 
      e2.id,
      e2.name,
      e2.type,
      e2.category,
      COUNT(DISTINCT mi.id) as shared_media_count,
      ARRAY_AGG(DISTINCT mi.title) as shared_media_titles
    FROM entity_mentions em1
    JOIN entity_mentions em2 ON em1.media_item_id = em2.media_item_id
    JOIN entities e2 ON em2.entity_id = e2.id
    JOIN media_items mi ON em1.media_item_id = mi.id
    WHERE em1.entity_id = $1 
      AND em2.entity_id != $1
    GROUP BY e2.id, e2.name, e2.type, e2.category
    ORDER BY shared_media_count DESC
    LIMIT 20
  `;
  
  const result = await query(connectionsQuery, [entityId]);
  return result.rows;
}

export default pool;