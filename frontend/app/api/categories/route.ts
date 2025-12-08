import { NextResponse } from 'next/server'
import axios from 'axios'

const SOLR_URL = process.env.SOLR_URL || 'http://solr:8983'
const SOLR_CORE = process.env.SOLR_CORE || 'news_core'

export async function GET() {
  try {
    // Get unique categories using Solr facet
    const solrQuery =
      `${SOLR_URL}/solr/${SOLR_CORE}/select?` +
      `q=*:*&` +
      `rows=0&` +
      `facet=true&` +
      `facet.field=category&` +
      `facet.limit=100&` +
      `wt=json`

    const response = await axios.get(solrQuery)
    const categories =
      response.data?.facet_counts?.facet_fields?.category || []
    
    // Extract category names (facet returns [name, count, name, count, ...])
    const categoryList: string[] = []
    for (let i = 0; i < categories.length; i += 2) {
      if (categories[i]) {
        categoryList.push(categories[i])
      }
    }

    return NextResponse.json({ categories: categoryList })
  } catch (error) {
    console.error(
      'Categories fetch error:',
      error instanceof Error ? error.message : 'Unknown error'
    )
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unknown error',
        categories: [],
      },
      { status: 500 }
    )
  }
}

