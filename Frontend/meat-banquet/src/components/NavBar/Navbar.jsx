import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import './Navbar.css'
import Logo from '../../assets/logo-1.png'
import { useCart } from '../../context/CartContext'

const CartIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
  </svg>
)

const UserIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
)

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
    <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
)

function Navbar() {
  const token = localStorage.getItem('token')
  const navigate = useNavigate()
  const location = useLocation()
  const { cart } = useCart()

  const [query, setQuery] = useState("")
  const totalItems = cart.length

  // keep the search box in sync with the URL (so it shows the current search, and clears elsewhere)
  useEffect(() => {
    if (location.pathname === '/search') {
      setQuery(new URLSearchParams(location.search).get('q') || "")
    } else {
      setQuery("")
    }
  }, [location.pathname, location.search])

  const handleSearch = (e) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    navigate(`/search?q=${encodeURIComponent(q)}`)
  }

  return (
    <nav className="nb-nav">
      <div className="nb-inner">

        <Link to="/" className="nb-logo">
          <img src={Logo} alt="Meat Banquet" className="nb-logo-img" />
          <span className="nb-brand">Meat<span className="nb-brand-accent"> Banquet</span></span>
        </Link>

        <form className="nb-search" onSubmit={handleSearch} role="search">
          <span className="nb-search-icon"><SearchIcon /></span>
          <input
            type="text"
            placeholder="Search chicken, mutton or vendors…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search"
          />
          {query && (
            <button type="button" className="nb-search-clear" onClick={() => setQuery("")} aria-label="Clear search">✕</button>
          )}
          <button type="submit" className="nb-search-btn">Search</button>
        </form>

        <div className="nb-actions">
          {!token ? (
            <>
              <Link to="/login" className="nb-link">Login</Link>
              <Link to="/signup" className="nb-pill nb-pill--red">Sign up</Link>
              <Link to="/vendor/register" className="nb-pill nb-pill--gold">
                <span className="nb-vendor-long">Become a Vendor</span>
                <span className="nb-vendor-short">Vendor</span>
              </Link>
            </>
          ) : null}

          <Link to="/cart" className="nb-icon-btn" aria-label="Cart">
            <CartIcon />
            {totalItems > 0 && <span className="nb-badge">{totalItems > 9 ? "9+" : totalItems}</span>}
          </Link>

          {token && (
            <Link to="/profile" className="nb-icon-btn" aria-label="Profile">
              <UserIcon />
            </Link>
          )}
        </div>

      </div>
    </nav>
  )
}

export default Navbar