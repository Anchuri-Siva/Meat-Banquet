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
          <img src={Logo} alt="Meat Banquet Logo" className="ft-logo" />
          <span className="ft-brand-name">Meat Banquet</span>
          <p className="ft-brand-tagline">Fresh meat. Local vendors. Your doorstep.</p>
        </div>

        {/* ── LINKS ── */}
        <div className="ft-col">
          <h4 className="ft-col-title">Quick Links</h4>
          <Link to="/aboutus" className="ft-link">About Us</Link>
          <Link to="/terms/user" className="ft-link">Terms &amp; Privacy</Link>
          <Link to="/allvendors" className="ft-link">All Vendors</Link>
          <Link to="/delivery-agent/signup" className="ft-link">Delivery Agent Signup</Link>
          <Link to="/delivery-agent/login" className="ft-link">Delivery Agent Login</Link>
        </div>

        {/* ── CONTACT ── */}
        <div className="ft-col">
          <h4 className="ft-col-title">Contact</h4>
          <a href="mailto:meatbaquet255@gmail.com" className="ft-link">meatbanquet255@gmail.com</a>
          <a href="tel:+919948978547" className="ft-link">+91 99489 78547</a>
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
