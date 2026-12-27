import { useState } from 'react'
import data from './data/karnatakaDirectory.json'

const cityOf = (address = '') => address.split(',').pop().replace(/[-\s]*\d{3}\s?\d{3}.*$/, '').trim()
const all = data.businesses.map((business) => ({ ...business, city: cityOf(business.address) }))
const cities = [...new Set(all.map((business) => business.city))].sort()
const PAGE = 12

export default function Directory({
  onChoose,
  onChooseOwner,
  selectedId,
  onSearchChange = () => {},
  ownerListings = [],
  ownerListingsLoading = false,
  ownerListingsError = '',
  ownerListingsConfigured = false,
  onRetryOwnerListings,
}) {
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const [page, setPage] = useState(0)
  const normalizedQuery = query.trim().toLowerCase()
  const words = normalizedQuery.split(/\s+/).filter(Boolean)
  const matches = (business, businessCity = cityOf(business.address)) => {
    const text = `${business.name} ${business.category || ''} ${business.address || ''} ${business.short_description || ''}`.toLowerCase()
    return (!city || businessCity === city) && words.every((word) => text.includes(word))
  }
  const results = [
    ...all.filter((business) => matches(business, business.city)).map((business) => ({ business, ownerSubmitted: false })),
    ...(normalizedQuery.length >= 2
      ? ownerListings.filter((business) => matches(business)).map((business) => ({ business, ownerSubmitted: true }))
      : []),
  ]
  const pages = Math.max(1, Math.ceil(results.length / PAGE))

  return (
    <section className="dir" id="directory">
      <p className="eyebrow">{all.length} listed businesses</p>
      <h2>Choose your shop or restaurant.</h2>
      <div className="dir-tools">
        <input
          type="search"
          aria-label="Search businesses"
          placeholder="Search name, area or dish"
          value={query}
          onChange={(event) => {
            const nextQuery = event.target.value
            setQuery(nextQuery)
            onSearchChange(nextQuery)
            setPage(0)
          }}
        />
        <select aria-label="City" value={city} onChange={(event) => { setCity(event.target.value); setPage(0) }}>
          <option value="">All cities</option>
          {cities.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>

      {normalizedQuery.length >= 2 && !ownerListingsConfigured && <p role="status">Owner-submitted listings need a Supabase connection.</p>}
      {normalizedQuery.length >= 2 && ownerListingsLoading && <p role="status">Loading owner-submitted listings…</p>}
      {normalizedQuery.length >= 2 && ownerListingsError && (
        <p role="status">{ownerListingsError} <button type="button" onClick={onRetryOwnerListings}>Try again</button></p>
      )}

      <div className="dir-grid">
        {results.slice(page * PAGE, (page + 1) * PAGE).map(({ business, ownerSubmitted }) => (
          <button
            type="button"
            key={`${ownerSubmitted ? 'owner' : 'directory'}-${business.id}`}
            className="dir-card"
            aria-pressed={business.id === selectedId}
            onClick={() => ownerSubmitted ? onChooseOwner(business) : onChoose(business)}
          >
            <i>{business.name[0]}</i>
            <b>{business.name}</b>
            <small>{ownerSubmitted ? `${cityOf(business.address) || 'Local'} · Owner submitted` : business.city}</small>
            <span>{business.short_description || business.category}</span>
          </button>
        ))}
      </div>
      {!results.length && <p>No listed business matches that search.</p>}
      <div className="dir-pager">
        <button type="button" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
        <span>{results.length} results · page {page + 1} of {pages}</span>
        <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </section>
  )
}
