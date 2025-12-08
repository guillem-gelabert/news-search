import { NextResponse } from 'next/server'
import axios from 'axios'
import fs from 'fs'
import path from 'path'
import { createHash } from 'crypto'
import { setProgress, resetProgress } from './progress/route'

const SOLR_URL = process.env.SOLR_URL || 'http://solr:8983'
const SOLR_CORE = process.env.SOLR_CORE || 'news_core'

// Generate ID from link or use hash
function generateId(link: string, index: number): string {
  if (link) {
    return createHash('md5').update(link).digest('hex')
  }
  return `doc_${index}`
}

export async function POST() {
  try {
    resetProgress()
    setProgress({ current: 0, total: 0, status: 'running' })

    // Read the JSONL file (mounted at /data in container)
    const dataPath = process.env.NODE_ENV === 'production' 
      ? '/data/News_Category_Dataset_v3.json'
      : path.join(process.cwd(), '../../data/News_Category_Dataset_v3.json')
    
    // Try container path first, then fallback to relative path
    let fileContent: string
    try {
      fileContent = fs.readFileSync('/data/News_Category_Dataset_v3.json', 'utf-8')
    } catch {
      fileContent = fs.readFileSync(path.join(process.cwd(), '../../data/News_Category_Dataset_v3.json'), 'utf-8')
    }
    const lines = fileContent.trim().split('\n')
    
    // Parse JSONL and prepare documents
    setProgress({ current: 0, total: lines.length, status: 'running' })
    
    const documents = lines.map((line, index) => {
      const doc = JSON.parse(line)
      const solrDoc: Record<string, any> = {
        id: generateId(doc.link || '', index),
        headline: doc.headline || '',
        category: doc.category || '',
        authors: doc.authors || '',
        short_description: doc.short_description || '',
        link: doc.link || ''
      }
      // Only add date if it exists
      if (doc.date) {
        solrDoc.date = `${doc.date}T00:00:00Z`
      }
      return solrDoc
    })

    // Clear existing index (optional - you can remove this if you want to append)
    try {
      setProgress({ current: 0, total: documents.length, status: 'running' })
      await axios.post(`${SOLR_URL}/solr/${SOLR_CORE}/update?commit=true`, {
        delete: { query: '*:*' }
      }, {
        headers: { 'Content-Type': 'application/json' }
      })
    } catch (err) {
      console.warn('Could not clear index:', err)
    }

    // Index documents in batches (Solr recommends batches of 1000)
    const batchSize = 1000
    let indexed = 0
    
    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize)
      
      await axios.post(
        `${SOLR_URL}/solr/${SOLR_CORE}/update?commit=false`,
        batch,
        {
          headers: { 'Content-Type': 'application/json' },
          params: { overwrite: 'true' }
        }
      )
      
      indexed += batch.length
      setProgress({ current: indexed, total: documents.length, status: 'running' })
      console.log(`Indexed ${indexed}/${documents.length} documents...`)
    }

    // Final commit
    await axios.post(`${SOLR_URL}/solr/${SOLR_CORE}/update?commit=true`, {})
    
    setProgress({ current: indexed, total: documents.length, status: 'complete' })

    return NextResponse.json({
      success: true,
      message: `Successfully indexed ${indexed} documents`,
      count: indexed
    })
  } catch (error) {
    console.error('Reindex error:', error)
    setProgress({ 
      current: 0, 
      total: 0, 
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error'
    })
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

