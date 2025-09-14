-- Unified Media Platform Database Schema
-- This schema supports entities from Patti Smith book, Merle Haggard podcast, and YouTube videos

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search

-- Create custom types
CREATE TYPE entity_type AS ENUM (
    'person',
    'place', 
    'organization',
    'work',
    'event',
    'concept',
    'music',
    'other'
);

CREATE TYPE media_source AS ENUM (
    'patti_smith_book',
    'merle_haggard_podcast',
    'youtube_video'
);

CREATE TYPE entity_category AS ENUM (
    'musician',
    'artist',
    'writer',
    'journalist',
    'photographer',
    'place',
    'location',
    'venue',
    'music',
    'album',
    'song',
    'music_festival',
    'organization',
    'entertainment',
    'technology',
    'historical',
    'transportation',
    'other'
);

-- Main entities table
CREATE TABLE entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type entity_type NOT NULL,
    category entity_category,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    importance_score INTEGER DEFAULT 50, -- 0-100 scale
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Media sources table
CREATE TABLE media_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source media_source NOT NULL,
    source_id TEXT NOT NULL, -- External ID from source system
    title TEXT NOT NULL,
    author TEXT,
    channel TEXT,
    duration TEXT,
    url TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(source, source_id)
);

-- Entity mentions in media
CREATE TABLE entity_mentions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    media_item_id UUID NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
    mention_count INTEGER DEFAULT 1,
    first_mention_position TEXT, -- Could be page number, timestamp, etc.
    context_snippets JSONB DEFAULT '[]', -- Array of text snippets
    timestamps JSONB DEFAULT '[]', -- Array of timestamps for audiovisual content
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Entity relationships
CREATE TABLE entity_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_a_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    entity_b_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL,
    strength DECIMAL(3,2) DEFAULT 0.5, -- 0.0 to 1.0
    shared_media_count INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    CONSTRAINT unique_relationship UNIQUE(entity_a_id, entity_b_id, relationship_type),
    CONSTRAINT no_self_relationship CHECK(entity_a_id != entity_b_id)
);

-- Themes and topics
CREATE TABLE themes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Entity-theme associations
CREATE TABLE entity_themes (
    entity_id UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    theme_id UUID NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
    relevance_score DECIMAL(3,2) DEFAULT 0.5, -- 0.0 to 1.0
    PRIMARY KEY (entity_id, theme_id)
);

-- Search cache for performance
CREATE TABLE search_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    query TEXT NOT NULL,
    results JSONB NOT NULL,
    result_count INTEGER,
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '1 hour'
);

-- Create indexes for performance
CREATE INDEX idx_entities_name ON entities USING GIN (name gin_trgm_ops);
CREATE INDEX idx_entities_type ON entities(type);
CREATE INDEX idx_entities_category ON entities(category);
CREATE INDEX idx_entities_importance ON entities(importance_score DESC);
CREATE INDEX idx_entities_metadata ON entities USING GIN (metadata);

CREATE INDEX idx_media_items_source ON media_items(source);
CREATE INDEX idx_media_items_source_id ON media_items(source, source_id);
CREATE INDEX idx_media_items_metadata ON media_items USING GIN (metadata);

CREATE INDEX idx_mentions_entity ON entity_mentions(entity_id);
CREATE INDEX idx_mentions_media ON entity_mentions(media_item_id);
CREATE INDEX idx_mentions_entity_media ON entity_mentions(entity_id, media_item_id);

CREATE INDEX idx_relationships_entity_a ON entity_relationships(entity_a_id);
CREATE INDEX idx_relationships_entity_b ON entity_relationships(entity_b_id);
CREATE INDEX idx_relationships_strength ON entity_relationships(strength DESC);

CREATE INDEX idx_search_cache_query ON search_cache(query);
CREATE INDEX idx_search_cache_expires ON search_cache(expires_at);

-- Full-text search configuration
ALTER TABLE entities ADD COLUMN search_vector tsvector;
CREATE INDEX idx_entities_search ON entities USING GIN(search_vector);

-- Trigger to update search vector
CREATE OR REPLACE FUNCTION update_search_vector() RETURNS trigger AS $$
BEGIN
    NEW.search_vector := 
        setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER entities_search_update 
    BEFORE INSERT OR UPDATE ON entities
    FOR EACH ROW EXECUTE FUNCTION update_search_vector();

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER entities_updated_at 
    BEFORE UPDATE ON entities
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Views for common queries
CREATE VIEW entity_popularity AS
SELECT 
    e.id,
    e.name,
    e.type,
    e.category,
    COUNT(DISTINCT em.media_item_id) as media_count,
    SUM(em.mention_count) as total_mentions,
    e.importance_score
FROM entities e
LEFT JOIN entity_mentions em ON e.id = em.entity_id
GROUP BY e.id, e.name, e.type, e.category, e.importance_score;

CREATE VIEW cross_media_entities AS
SELECT 
    e.id,
    e.name,
    e.type,
    e.category,
    COUNT(DISTINCT mi.source) as source_count,
    ARRAY_AGG(DISTINCT mi.source) as sources
FROM entities e
JOIN entity_mentions em ON e.id = em.entity_id
JOIN media_items mi ON em.media_item_id = mi.id
GROUP BY e.id, e.name, e.type, e.category
HAVING COUNT(DISTINCT mi.source) > 1;

-- Sample data insertion functions
CREATE OR REPLACE FUNCTION find_or_create_entity(
    p_name TEXT,
    p_type entity_type,
    p_category entity_category DEFAULT NULL,
    p_description TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    v_entity_id UUID;
BEGIN
    -- Try to find existing entity
    SELECT id INTO v_entity_id 
    FROM entities 
    WHERE LOWER(name) = LOWER(p_name) AND type = p_type
    LIMIT 1;
    
    -- Create if not found
    IF v_entity_id IS NULL THEN
        INSERT INTO entities (name, type, category, description)
        VALUES (p_name, p_type, p_category, p_description)
        RETURNING id INTO v_entity_id;
    END IF;
    
    RETURN v_entity_id;
END;
$$ LANGUAGE plpgsql;

-- Add comment documentation
COMMENT ON TABLE entities IS 'Core table storing all entities across media sources';
COMMENT ON TABLE media_items IS 'All media sources: books, podcasts, videos';
COMMENT ON TABLE entity_mentions IS 'Links entities to their appearances in media';
COMMENT ON TABLE entity_relationships IS 'Relationships between entities';
COMMENT ON COLUMN entities.importance_score IS 'Entity importance/relevance score (0-100)';
COMMENT ON COLUMN entity_relationships.strength IS 'Relationship strength (0.0-1.0)';