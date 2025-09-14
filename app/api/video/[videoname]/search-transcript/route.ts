import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ videoname: string }> }
) {
  try {
    const { videoname: videoName } = await params;
    const searchParams = request.nextUrl.searchParams.toString();
    
    // Proxy to YouTube Analysis Viewer API
    const response = await fetch(
      `http://localhost:3001/api/video/${videoName}/search-transcript?${searchParams}`,
      {
        headers: {
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) {
      return NextResponse.json({ matches: [] });
    }

    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error searching transcript:', error);
    
    return NextResponse.json({ matches: [] });
  }
}