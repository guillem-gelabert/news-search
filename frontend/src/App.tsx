import { useState, FormEvent } from 'react'
import axios from 'axios'
import './App.css'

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

function App() {
  const [query, setQuery] = useState<string>('')
  const [results, setResults] = useState<Article[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    setError(null)

    try {
      const response = await axios.get<SolrResponse>('/api/search', {
        params: { q: query }
      })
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

export default App

