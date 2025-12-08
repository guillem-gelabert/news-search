'use client'

import { useState, FormEvent, useEffect } from 'react'
import axios from 'axios'
import './globals.css'

interface Article {
  id: string
  headline?: string
  category?: string
  date?: string
  authors?: string
  short_description?: string
  link?: string
}

interface SolrResponse {
  response?: {
    docs: Article[]
  }
}

export default function Home() {
  const [query, setQuery] = useState<string>('')
  const [category, setCategory] = useState<string>('')
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')
  const [categories, setCategories] = useState<string[]>([])
  const [results, setResults] = useState<Article[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [reindexing, setReindexing] = useState<boolean>(false)
  const [reindexMessage, setReindexMessage] = useState<string | null>(null)
  const [documentCount, setDocumentCount] = useState<number | null>(null)
  const [reindexProgress, setReindexProgress] = useState<{ current: number; total: number; status: string } | null>(null)

  const fetchDocumentCount = async () => {
    try {
      const response = await axios.get<{ count: number }>('/api/count')
      setDocumentCount(response.data.count)
    } catch (err) {
      console.error('Failed to load document count:', err)
    }
  }

  useEffect(() => {
    // Fetch categories and document count on mount
    axios.get<{ categories: string[] }>('/api/categories')
      .then(res => setCategories(res.data.categories))
      .catch(err => console.error('Failed to load categories:', err))
    
    fetchDocumentCount()
  }, [])

  const handleSearch = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!query.trim() && !category && !dateFrom && !dateTo) return

    setLoading(true)
    setError(null)

    try {
      const params: Record<string, string> = { q: query || '*:*' }
      if (category) params.category = category
      // Convert date-only format (YYYY-MM-DD) to full ISO-8601 datetime for Solr
      if (dateFrom) params.dateFrom = `${dateFrom}T00:00:00Z`
      if (dateTo) params.dateTo = `${dateTo}T23:59:59Z`

      const response = await axios.get<SolrResponse>('/api/search', { params })
      setResults(response.data.response?.docs || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const handleReindex = async () => {
    setReindexing(true)
    setReindexMessage(null)
    setError(null)
    setReindexProgress(null)

    // Start polling for progress
    const progressInterval = setInterval(async () => {
      try {
        const progressResponse = await axios.get<{ current: number; total: number; status: string }>('/api/reindex/progress')
        setReindexProgress(progressResponse.data)
        
        if (progressResponse.data.status === 'complete' || progressResponse.data.status === 'error') {
          clearInterval(progressInterval)
        }
      } catch (err) {
        console.error('Failed to fetch progress:', err)
      }
    }, 500) // Poll every 500ms

    try {
      const response = await axios.post<{ success: boolean; message?: string; error?: string; count?: number }>('/api/reindex')
      clearInterval(progressInterval)
      
      if (response.data.success) {
        setReindexMessage(response.data.message || `Successfully indexed ${response.data.count} documents`)
        // Refresh categories and document count after reindexing
        axios.get<{ categories: string[] }>('/api/categories')
          .then(res => setCategories(res.data.categories))
          .catch(err => console.error('Failed to reload categories:', err))
        fetchDocumentCount()
        // Clear progress after a delay
        setTimeout(() => setReindexProgress(null), 3000)
      } else {
        setError(response.data.error || 'Reindexing failed')
        setReindexProgress(null)
      }
    } catch (err) {
      clearInterval(progressInterval)
      setError(err instanceof Error ? err.message : 'Reindexing failed')
      setReindexProgress(null)
    } finally {
      setReindexing(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>News Search</h1>
          {documentCount !== null && (
            <div style={{ fontSize: '0.9rem', marginTop: '0.5rem', opacity: 0.9 }}>
              {documentCount.toLocaleString()} document{documentCount !== 1 ? 's' : ''} indexed
            </div>
          )}
        </div>
        <button
          onClick={handleReindex}
          disabled={reindexing}
          className="reindex-button"
        >
          {reindexing ? 'Reindexing...' : 'Reindex'}
        </button>
      </header>
      <main className="main">
        <form onSubmit={handleSearch} className="search-form">
          <div className="search-row">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search news articles..."
              className="search-input"
            />
            <button type="submit" disabled={loading} className="search-button">
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
          <div className="filters-row">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="filter-select"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              placeholder="From date"
              className="filter-date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              placeholder="To date"
              className="filter-date"
            />
          </div>
        </form>

        {error && <div className="error">Error: {error}</div>}
        {reindexMessage && <div style={{ padding: '12px', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px', marginBottom: '16px' }}>{reindexMessage}</div>}
        
        {reindexProgress && reindexProgress.status === 'running' && (
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', color: '#666' }}>
              <span>Indexing documents...</span>
              <span>{reindexProgress.current.toLocaleString()} / {reindexProgress.total.toLocaleString()}</span>
            </div>
            <div style={{ width: '100%', height: '24px', backgroundColor: '#e0e0e0', borderRadius: '12px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${(reindexProgress.current / reindexProgress.total) * 100}%`,
                  height: '100%',
                  backgroundColor: '#27ae60',
                  transition: 'width 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '0.75rem',
                  fontWeight: '500'
                }}
              >
                {reindexProgress.total > 0 && `${Math.round((reindexProgress.current / reindexProgress.total) * 100)}%`}
              </div>
            </div>
          </div>
        )}

        <div className="results">
          {results.length > 0 && (
            <div className="results-count">
              Found {results.length} result{results.length !== 1 ? 's' : ''}
            </div>
          )}
          {results.map((article) => (
            <article key={article.id} className="article">
              <h2 className="article-headline">{article.headline}</h2>
              <div className="article-meta">
                {article.category && (
                  <span className="article-category">{article.category}</span>
                )}
                {article.date && (
                  <span className="article-date">{article.date}</span>
                )}
                {article.authors && (
                  <span className="article-authors">{article.authors}</span>
                )}
              </div>
              {article.short_description && (
                <p className="article-description">{article.short_description}</p>
              )}
              {article.link && (
                <a
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="article-link"
                >
                  Read more →
                </a>
              )}
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}

