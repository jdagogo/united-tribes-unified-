import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs/promises';

const execAsync = promisify(exec);

export async function POST() {
  try {
    // Path to the data-lake build script
    const scriptPath = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/scripts/build_data_lake.py';
    const projectDir = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer';
    
    // Check if script exists
    try {
      await fs.access(scriptPath);
    } catch {
      return NextResponse.json(
        { error: 'Data lake build script not found' },
        { status: 404 }
      );
    }
    
    console.log('Starting data-lake rebuild...');
    
    // Execute the Python script with a longer timeout for large datasets
    const { stdout, stderr } = await execAsync(
      `cd "${projectDir}" && python3 "${scriptPath}"`,
      { 
        timeout: 600000, // 10 minutes timeout
        maxBuffer: 1024 * 1024 * 10 // 10MB buffer
      }
    );
    
    if (stderr && !stderr.includes('Warning')) {
      console.error('Build script stderr:', stderr);
    }
    
    // Parse the output to get statistics
    const lines = stdout.split('\n');
    const stats = {
      totalVideos: 0,
      uniqueTerms: 0,
      entityReferences: 0
    };
    
    // Extract statistics from output
    for (const line of lines) {
      if (line.includes('Total videos indexed:')) {
        stats.totalVideos = parseInt(line.match(/\d+/)?.[0] || '0');
      } else if (line.includes('Unique terms:')) {
        stats.uniqueTerms = parseInt(line.match(/\d+/)?.[0] || '0');
      } else if (line.includes('Entity references:')) {
        stats.entityReferences = parseInt(line.match(/\d+/)?.[0] || '0');
      }
    }
    
    console.log('Data-lake rebuild completed:', stats);
    
    return NextResponse.json({
      success: true,
      message: 'Data lake rebuilt successfully',
      stats,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Error rebuilding data lake:', error);
    return NextResponse.json(
      { 
        error: 'Failed to rebuild data lake',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check rebuild status
export async function GET() {
  try {
    // Check when data-lake was last modified
    const dataLakePath = '/Users/j.d.heilprin/Desktop/my-claude/podcast-test/youtube-analysis-viewer/data-lake';
    const indexPath = path.join(dataLakePath, 'full_text_index.json');
    
    const stats = await fs.stat(indexPath);
    const lastModified = stats.mtime;
    
    return NextResponse.json({
      lastRebuild: lastModified.toISOString(),
      ageInMinutes: Math.floor((Date.now() - lastModified.getTime()) / 60000)
    });
    
  } catch (error) {
    return NextResponse.json(
      { error: 'Could not determine data-lake status' },
      { status: 500 }
    );
  }
}