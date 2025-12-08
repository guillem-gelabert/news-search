import { NextResponse } from 'next/server'
import axios from 'axios'

const SOLR_URL = process.env.SOLR_URL || 'http://solr:8983'
const SOLR_CORE = process.env.SOLR_CORE || 'news_core'

export async function GET() {
  try {
    const solrQuery = `${SOLR_URL}/solr/${SOLR_CORE}/select?q=*:*&rows=0&wt=json`
    const response = await axios.get(solrQuery)
    const count = response.data?.response?.numFound || 0
    
    return NextResponse.json({ count })
  } catch (error) {
    console.error('Count fetch error:', error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unknown error',
        count: 0
      },
      { status: 500 }
    )
  }
}

