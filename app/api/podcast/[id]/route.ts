import { NextRequest, NextResponse } from 'next/server';

// Mock data for Merle Haggard analysis
const MERLE_HAGGARD_DEMO_ID = "e75f6415-5238-488d-9de5-5583c2d0a3d6";

function getMerleHaggardAnalysis() {
  return {
    id: MERLE_HAGGARD_DEMO_ID,
    title: "Merle Haggard: My House of Memories",
    author: "Merle Haggard with Tom Carter",
    duration: 16560, // 4.6 hours in seconds
    entityAnalysis: [
      { 
        entity: { 
          name: "Johnny Cash", 
          category: "musician", 
          metadata: { 
            description: "Legendary country singer and friend of Merle Haggard",
            yearsActive: "1954-2003"
          } 
        }, 
        mentions: [
          { timestamp: 330, context: "Johnny Cash visited me at San Quentin and changed my life" },
          { timestamp: 1245, context: "Touring with Johnny was one of the highlights of my career" }
        ],
        mentionCount: 12
      },
      { 
        entity: { 
          name: "Willie Nelson", 
          category: "musician", 
          metadata: { 
            description: "Country music icon and frequent collaborator",
            yearsActive: "1956-present"
          } 
        }, 
        mentions: [
          { timestamp: 765, context: "Willie and I wrote 'Pancho and Lefty' together" },
          { timestamp: 2100, context: "The Highwaymen tours with Willie, Johnny, and Kris" }
        ],
        mentionCount: 18
      },
      { 
        entity: { 
          name: "Bakersfield", 
          category: "place", 
          metadata: { 
            description: "California city, birthplace of the Bakersfield sound",
            significance: "Merle's hometown and musical roots"
          } 
        }, 
        mentions: [
          { timestamp: 135, context: "Growing up in Bakersfield shaped my whole musical style" },
          { timestamp: 890, context: "The Bakersfield sound was our answer to Nashville" }
        ],
        mentionCount: 25
      },
      { 
        entity: { 
          name: "San Quentin State Prison", 
          category: "place", 
          metadata: { 
            description: "California state prison where Merle was incarcerated",
            years: "1958-1960"
          } 
        }, 
        mentions: [
          { timestamp: 1100, context: "My time at San Quentin was a turning point" },
          { timestamp: 1500, context: "Johnny Cash's concert at San Quentin inspired me" }
        ],
        mentionCount: 15
      },
      { 
        entity: { 
          name: "Okie from Muskogee", 
          category: "music", 
          metadata: { 
            description: "Merle Haggard's signature song from 1969",
            chartPosition: "#1 Country, #41 Pop"
          } 
        }, 
        mentions: [
          { timestamp: 1500, context: "We wrote 'Okie from Muskogee' on the tour bus" },
          { timestamp: 2200, context: "People still misunderstand what that song meant" }
        ],
        mentionCount: 8
      },
      { 
        entity: { 
          name: "Buck Owens", 
          category: "musician", 
          metadata: { 
            description: "Country singer and Bakersfield sound pioneer",
            relationship: "Friend and musical influence"
          } 
        }, 
        mentions: [
          { timestamp: 490, context: "Buck Owens showed me how to make it in Nashville from Bakersfield" }
        ],
        mentionCount: 10
      },
      { 
        entity: { 
          name: "Nashville", 
          category: "place", 
          metadata: { 
            description: "Music City, country music capital",
            significance: "Traditional country music establishment"
          } 
        }, 
        mentions: [
          { timestamp: 930, context: "Nashville wanted to polish our sound, but we kept it raw" }
        ],
        mentionCount: 20
      },
      { 
        entity: { 
          name: "Grand Ole Opry", 
          category: "organization", 
          metadata: { 
            description: "Famous country music venue and radio show",
            founded: "1925"
          } 
        }, 
        mentions: [
          { timestamp: 1320, context: "Playing the Grand Ole Opry was a dream come true" }
        ],
        mentionCount: 6
      },
      { 
        entity: { 
          name: "Bob Wills", 
          category: "musician", 
          metadata: { 
            description: "Western swing musician and bandleader",
            influence: "Major influence on Haggard's musical style"
          } 
        }, 
        mentions: [
          { timestamp: 465, context: "Bob Wills taught me about Western swing" }
        ],
        mentionCount: 7
      },
      { 
        entity: { 
          name: "Lefty Frizzell", 
          category: "musician", 
          metadata: { 
            description: "Country singer who influenced Haggard's vocal style",
            years: "1928-1975"
          } 
        }, 
        mentions: [
          { timestamp: 200, context: "I learned to sing by listening to Lefty Frizzell records" }
        ],
        mentionCount: 5
      },
      { 
        entity: { 
          name: "Mama Tried", 
          category: "music", 
          metadata: { 
            description: "Autobiographical song by Merle Haggard (1968)",
            chartPosition: "#1 Country"
          } 
        }, 
        mentions: [
          { timestamp: 1650, context: "'Mama Tried' was the most personal song I ever wrote" }
        ],
        mentionCount: 4
      },
      { 
        entity: { 
          name: "The Strangers", 
          category: "organization", 
          metadata: { 
            description: "Merle Haggard's backing band",
            formed: "1965"
          } 
        }, 
        mentions: [
          { timestamp: 800, context: "The Strangers were the best band in country music" }
        ],
        mentionCount: 12
      }
    ],
    categories: {
      musician: { count: 5 },
      place: { count: 3 },
      music: { count: 2 },
      organization: { count: 2 }
    },
    totalNavigationTriggers: 156,
    transcript: {
      duration: 16560,
      wordCount: 43263
    }
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // For the Merle Haggard demo, return mock data
  if (params.id === MERLE_HAGGARD_DEMO_ID) {
    return NextResponse.json(getMerleHaggardAnalysis());
  }

  // For other IDs, try to proxy to port 3000 (though it may not exist)
  try {
    const response = await fetch(`http://localhost:3000/api/podcast/${params.id}`, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `API responded with status ${response.status}` },
        { status: 404 }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error proxying podcast analysis:', error);
    
    return NextResponse.json(
      { 
        error: 'Podcast analysis API not available. Using demo data only.',
        id: params.id
      },
      { status: 404 }
    );
  }
}