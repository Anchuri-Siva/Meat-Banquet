import React, { useState } from 'react'
import './Navbar.css'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../../assets/logo-1.png'
import { useCart } from '../../context/CartContext'

function Navbar() {

  const token = localStorage.getItem('token')
  const navigate = useNavigate()
  const { cart } = useCart()

  const [query, setQuery] = useState("")

  // 🛒 total items
  const totalItems = cart.length

  // 🔍 search
  const handleSearch = (e) => {
    e.preventDefault()

    if (!query.trim()) return

    navigate(`/search?q=${query}`)
  }

  return (
    <nav className="navbar">

      {/* LEFT */}
      <div className="nav-left">
        <Link to="/" className="logo">
          <img src={Logo} alt="logo" className='icon rounded' width="32" height="32" />
          <span className="brand">
            Meat<span className="banquet"> Banquet</span>
          </span>
        </Link>
      </div>

      {/* CENTER */}
      <div className="nav-center">
        <form className="search" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search chicken cuts or nearby vendors..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>
      </div>

      {/* RIGHT */}
      <div className="nav-right">

        {!token ? (
          <>
            <Link to="/login" className='login-link'>Login</Link>
            <Link to="/signup" className='signup-link'>Sign up</Link>
            <Link to="/vendor/register" className="vendor-link">
              Become a Vendor
            </Link>

            {/* CART (OLD ICON KEPT) */}
            <div className="cart-wrapper">
              <Link className="icon" to={'/cart'}>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="bi bi-cart3" viewBox="0 0 16 16">
                  <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .49.598l-1 5a.5.5 0 0 1-.465.401l-9.397.472L4.415 11H13a.5.5 0 0 1 0 1H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5M3.102 4l.84 4.479 9.144-.459L13.89 4zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4m7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4m-7 1a1 1 0 1 1 0 2 1 1 0 0 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2"/>
                </svg>

                {totalItems > 0 && (
                  <span className="cart-badge">{totalItems}</span>
                )}
              </Link>
            </div>
          </>
        ) : (
          <>
            {/* CART (OLD ICON KEPT) */}
            <div className="cart-wrapper">
              <Link className="icon" to={'/cart'}>
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="bi bi-cart3" viewBox="0 0 16 16">
                  <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .49.598l-1 5a.5.5 0 0 1-.465.401l-9.397.472L4.415 11H13a.5.5 0 0 1 0 1H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5M3.102 4l.84 4.479 9.144-.459L13.89 4zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4m7 0a2 2 0 1 0 0 4 2 2 0 0 0 0 4m-7 1a1 1 0 1 1 0 2 1 1 0 0 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2"/>
                </svg>

                {totalItems > 0 && (
                  <span className="cart-badge">{totalItems}</span>
                )}
              </Link>
            </div>

            {/* PROFILE (OLD ICON KEPT) */}
            <Link className="icon" to={'/profile'}>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" className="bi bi-person-fill" viewBox="0 0 16 16">
                <path d="M3 14s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1zm5-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6"/>
              </svg>
            </Link>
          </>
        )}

      </div>

    </nav>
  )
}

export default Navbar