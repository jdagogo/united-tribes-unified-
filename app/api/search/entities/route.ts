import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    // Load the cross-video index
    const indexPath = path.join(
      '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer',
      'data-lake',
      'enhanced_entities',
      'cross_video_index.json'
    );
    
    if (!fs.existsSync(indexPath)) {
      return NextResponse.json({}, { status: 200 });
    }
    
    const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    
    return NextResponse.json(indexData);
  } catch (error) {
    console.error('Error loading entities:', error);
    return NextResponse.json({ error: 'Failed to load entities' }, { status: 500 });
  }
}