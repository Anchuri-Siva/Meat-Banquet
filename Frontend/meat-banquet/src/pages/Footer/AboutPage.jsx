import React from 'react'
import './AboutPage.css'
import Logo from '../../assets/logo.png'
import FounderImg from '../../assets/founder.png'

function AboutPage() {
  return (
    <>
      <div className="ab-page">

        {/* ── HERO ── */}
        <div className="ab-hero">
          <div className="ab-hero-inner">
            <img src={Logo} alt="Meat Banquet Logo" className="ab-logo" />
            <h1 className="ab-title">Meat Banquet</h1>
            <p className="ab-tagline">
              Connecting local meat vendors with customers —<br className="ab-br" /> fresh, fast, and reliable.
            </p>
          </div>
        </div>

        <div className="ab-content">

          {/* ── WHO WE ARE ── */}
          <section className="ab-section ab-who">
            <div className="ab-section-label">About Us</div>
            <h2 className="ab-section-title">Who We Are</h2>
            <p className="ab-section-body">
              Meat Banquet is a local marketplace platform that connects customers with nearby
              trusted chicken and meat vendors. Our goal is to make fresh meat ordering simple,
              fast, and accessible — while supporting local businesses in your community.
            </p>
          </section>

          {/* ── HOW IT WORKS ── */}
          <section className="ab-section">
            <div className="ab-section-label">Process</div>
            <h2 className="ab-section-title">How It Works</h2>
            <div className="ab-steps">
              {[
                { num: '01', title: 'Browse Vendors', body: 'Explore nearby local meat shops available on the platform.' },
                { num: '02', title: 'Place Order', body: 'Select your items and place the order easily in a few taps.' },
                { num: '03', title: 'Vendor Prepares', body: 'The vendor prepares your order fresh at their shop.' },
                { num: '04', title: 'Get Delivered', body: 'Our delivery partner picks it up and brings it to your doorstep.' },
              ].map((s) => (
                <div className="ab-step" key={s.num}>
                  <span className="ab-step-num">{s.num}</span>
                  <div>
                    <h3 className="ab-step-title">{s.title}</h3>
                    <p className="ab-step-body">{s.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── WHY CHOOSE US ── */}
          <section className="ab-section">
            <div className="ab-section-label">Benefits</div>
            <h2 className="ab-section-title">Why Choose Us</h2>
            <div className="ab-features">
              {[
                { icon: '🥩', title: 'Fresh Products',        body: 'Directly from local vendors — no middle storage, no compromise.' },
                { icon: '🚀', title: 'Fast Delivery',         body: 'Quick pickup and delivery so your order arrives at its freshest.' },
                { icon: '🏪', title: 'Local Support',         body: 'We help small vendors grow their business digitally.' },
                { icon: '💰', title: 'Transparent Pricing',   body: 'No hidden charges — what you see is exactly what you pay.' },
              ].map((f) => (
                <div className="ab-feature" key={f.title}>
                  <span className="ab-feature-icon">{f.icon}</span>
                  <h4 className="ab-feature-title">{f.title}</h4>
                  <p className="ab-feature-body">{f.body}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── FOUNDER ── */}
          <section className="ab-section ab-founder">
            <div className="ab-section-label">Founder</div>

            <div className="ab-founder-box">
              <div className="ab-founder-photo-wrap">
                <img src={FounderImg} alt="Siva Anchuri, founder of Meat Banquet" className="ab-founder-img" />
                
              </div>

              <div className="ab-founder-info">
                <h3 className="ab-founder-name">Siva Anchuri</h3>
                <p className="ab-founder-role">MERN Stack Developer</p>

                <div className="ab-founder-body">
                <p>
                  I completed my MCA in 2025 and soon after began building Meat Banquet with a clear vision — to simplify how people access fresh meat while empowering local vendors through technology. From designing the platform to working closely with vendors and customers, this journey has been about creating a reliable and seamless experience for everyone involved.
                </p>

                <p>
                  Meat Banquet is built with a strong focus on quality, trust, and convenience. Every order reflects our commitment to freshness and customer satisfaction. As we continue to grow, the goal remains the same — to strengthen local businesses, improve delivery efficiency, and build a platform people can depend on every day.
                </p>
              </div>
              </div>
            </div>
          </section>

          {/* ── FOOTER NOTE ── */}
          <div className="ab-note">
            <span className="ab-note-icon">🌱</span>
            <p>
              Meat Banquet is currently operating as a side project to explore and improve
              the local meat delivery ecosystem.
            </p>
          </div>

        </div>
      </div>
    </>
  )
}

export default AboutPage
