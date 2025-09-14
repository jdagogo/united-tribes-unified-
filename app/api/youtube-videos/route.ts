import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    // Fetch from the YouTube Analysis Viewer API
    const response = await fetch('http://localhost:3001/api/videos', {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`API responded with status ${response.status}`);
    }

    const data = await response.json();
    
    // Return the data with proper CORS headers
    return NextResponse.json(data, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('Error fetching videos from YouTube Analysis Viewer:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch videos', 
        message: error instanceof Error ? error.message : 'Unknown error',
        details: 'Ensure YouTube Analysis Viewer is running on port 3001'
      },
      { 
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}

// Handle OPTIONS requests for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}