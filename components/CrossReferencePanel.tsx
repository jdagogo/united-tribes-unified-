'use client';

import { useState, useEffect } from 'react';
import styles from './CrossReferencePanel.module.css';

interface CrossReferenceProps {
  searchTerm: string;
  onEntityClick?: (entity: string) => void;
  onVideoClick?: (videoId: string) => void;
}

export default function CrossReferencePanel({ searchTerm, onEntityClick, onVideoClick }: CrossReferenceProps) {
  const [crossRefs, setCrossRefs] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (searchTerm && searchTerm.length >= 2) {
      loadCrossReferences();
    }
  }, [searchTerm]);

  const loadCrossReferences = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/cross-reference?q=${encodeURIComponent(searchTerm)}`);
      if (response.ok) {
        const data = await response.json();
        setCrossRefs(data.crossReferences);
      }
    } catch (error) {
      console.error('Failed to load cross-references:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!searchTerm || loading) {
    return null;
  }

  if (!crossRefs) {
    return null;
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3>Cross-Reference Explorer: "{searchTerm}"</h3>
        <button 
          className={styles.toggleButton}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? '−' : '+'}
        </button>
      </div>

      {expanded && (
        <div className={styles.content}>
          <div className={styles.section}>
            <h4>📊 Overview</h4>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Total Mentions:</span>
                <span className={styles.statValue}>{crossRefs.totalMentions}</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statLabel}>Videos:</span>
                <span className={styles.statValue}>{crossRefs.videosMentioning?.length || 0}</span>
              </div>
            </div>
          </div>

          {crossRefs.speakers && crossRefs.speakers.length > 0 && (
            <div className={styles.section}>
              <h4>🎤 Who Talked About It</h4>
              <div className={styles.speakerList}>
                {crossRefs.speakers.slice(0, 10).map((speaker: string, idx: number) => (
                  <span key={idx} className={styles.speaker}>
                    {speaker}
                  </span>
                ))}
              </div>
            </div>
          )}

          {crossRefs.nearbyTopics && Object.keys(crossRefs.nearbyTopics).length > 0 && (
            <div className={styles.section}>
              <h4>🔗 Related Topics Discussed Nearby</h4>
              <div className={styles.topicCloud}>
                {Object.entries(crossRefs.nearbyTopics).slice(0, 12).map(([topic, count]: [string, any]) => (
                  <button
                    key={topic}
                    className={styles.topicChip}
                    onClick={() => onEntityClick?.(topic)}
                    style={{ 
                      fontSize: `${Math.min(1.2, 0.8 + (count / 10))}rem`,
                      opacity: Math.min(1, 0.5 + (count / 20))
                    }}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          {crossRefs.relatedEntities && Object.keys(crossRefs.relatedEntities).length > 0 && (
            <div className={styles.section}>
              <h4>👥 Related People, Places & Works</h4>
              <div className={styles.entityList}>
                {Object.entries(crossRefs.relatedEntities).slice(0, 15).map(([entity, data]: [string, any]) => (
                  <div key={entity} className={styles.entity}>
                    <button
                      className={styles.entityName}
                      onClick={() => onEntityClick?.(entity)}
                    >
                      {entity}
                    </button>
                    <span className={styles.entityCount}>({data.count})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {crossRefs.videosMentioning && crossRefs.videosMentioning.length > 0 && (
            <div className={styles.section}>
              <h4>📹 Videos Mentioning "{searchTerm}"</h4>
              <div className={styles.videoList}>
                {crossRefs.videosMentioning.slice(0, 5).map((video: any) => (
                  <div 
                    key={video.videoId} 
                    className={styles.videoItem}
                    onClick={() => onVideoClick?.(video.videoId)}
                  >
                    <div className={styles.videoTitle}>
                      {video.title}
                    </div>
                    <div className={styles.videoMeta}>
                      {video.mentionCount} mention{video.mentionCount !== 1 ? 's' : ''}
                      {video.channel && ` • ${video.channel}`}
                    </div>
                    {video.contexts && video.contexts[0] && (
                      <div className={styles.videoContext}>
                        "{video.contexts[0].text}..."
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}