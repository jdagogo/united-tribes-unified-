import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ videoname: string }> }
) {
  try {
    const { videoname: videoName } = await params;
    
    // Proxy to YouTube Analysis Viewer API
    const response = await fetch(`http://localhost:3001/api/video/${videoName}/transcript`, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`API responded with status ${response.status}`);
    }

    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching transcript:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch transcript',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}