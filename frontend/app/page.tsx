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

  useEffect(() => {
    // Fetch categories on mount
    axios.get<{ categories: string[] }>('/api/categories')
      .then(res => setCategories(res.data.categories))
      .catch(err => console.error('Failed to load categories:', err))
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

  return (
    <div className="app">
      <header className="header">
        <h1>News Search</h1>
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

