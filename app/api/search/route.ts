import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Proxy to YouTube Analysis Viewer API
    const searchParams = request.nextUrl.searchParams.toString();
    const response = await fetch(`http://localhost:3001/api/search?${searchParams}`, {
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
    console.error('Error proxying search:', error);
    
    return NextResponse.json(
      { 
        results: [],
        query: request.nextUrl.searchParams.get('q') || '',
        type: request.nextUrl.searchParams.get('type') || 'all',
        totalResults: 0,
        error: error instanceof Error ? error.message : 'Search failed'
      },
      { status: 500 }
    );
  }
}