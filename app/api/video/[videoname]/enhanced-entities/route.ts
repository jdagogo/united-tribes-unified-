import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ videoname: string }> }
) {
  try {
    const { videoname: videoName } = await params;
    
    // Proxy to YouTube Analysis Viewer API
    const response = await fetch(`http://localhost:3001/api/video/${videoName}/enhanced-entities`, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      // Return empty entities if not found
      return NextResponse.json({ entities: {} });
    }

    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching enhanced entities:', error);
    
    // Return empty entities on error
    return NextResponse.json({ entities: {} });
  }
}