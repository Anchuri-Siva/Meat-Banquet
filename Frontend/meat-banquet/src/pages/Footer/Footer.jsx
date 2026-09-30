import React from 'react'
import './Footer.css'
import { Link } from 'react-router-dom'
import Logo from '../../assets/logo.png'

function Footer() {
  return (
    <footer className="ft-footer">
      <div className="ft-inner">

        {/* ── BRAND ── */}
        <div className="ft-brand">
          <div className="ft-brand-row">
            <img src={Logo} alt="Meat Banquet Logo" className="ft-logo" />
            <span className="ft-brand-name">Meat Banquet</span>
          </div>
          <p className="ft-brand-tagline">Fresh meat. Local vendors. Your doorstep.</p>
        </div>

        {/* ── EXPLORE ── */}
        <nav className="ft-col" aria-label="Quick links">
          <h4 className="ft-col-title">Quick Links</h4>
          <Link to="/aboutus" className="ft-link">About Us</Link>
          <Link to="/allvendors" className="ft-link">All Vendors</Link>
          <Link to="/terms/user" className="ft-link">Terms &amp; Privacy</Link>
        </nav>

        {/* ── DELIVERY AGENTS ── */}
        <nav className="ft-col" aria-label="Delivery agents">
          <h4 className="ft-col-title">Delivery Agents</h4>
          <Link to="/delivery-agent/signup" className="ft-link">Delivery Agent Signup</Link>
          <Link to="/delivery-agent/login" className="ft-link">Delivery Agent Login</Link>
        </nav>
        {/* ── VENDORS ── */}
        <nav className="ft-col" aria-label="Vendors">
          <h4 className="ft-col-title">Vendors</h4>
          <Link to="/vendor/register" className="ft-link">Vendor Signup</Link>
          <Link to="/vendor/login" className="ft-link">Vendor Login</Link>
        </nav>

        {/* ── CONTACT ── */}
        <div className="ft-col ft-col--contact">
          <h4 className="ft-col-title">Contact</h4>

          <a href="mailto:meatbaquet255@gmail.com" className="ft-contact">
            <span className="ft-contact-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </span>
            <span>meatbanquet255@gmail.com</span>
          </a>

          <a href="tel:+919948978547" className="ft-contact">
            <span className="ft-contact-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
              </svg>
            </span>
            <span>+91 99489 78547</span>
          </a>
        </div>

      </div>

      {/* ── BOTTOM BAR ── */}
      <div className="ft-bottom">
        <p>© 2026 Meat Banquet. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default Footer