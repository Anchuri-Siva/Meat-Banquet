import React, { useEffect, useState } from "react"
import "./AgentProfile.css"

const StatusBadge = ({ status }) => (
  <span className={`status ${status}`}>{status}</span>
)

const DocThumb = ({ src, label, onClick }) => {
  if (!src) return null
  return (
    <button type="button" className="doc-thumb" onClick={() => onClick(src, label)}>
      <img src={src} alt={label} />
      <span>{label}</span>
    </button>
  )
}

const Row = ({ label, value }) => (
  <div className="ap-detail-row">
    <span className="ap-detail-label">{label}</span>
    <span className="ap-detail-value">{value || "—"}</span>
  </div>
)

function AgentProfile() {
  const [agent, setAgent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(
          import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/me",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("deliveryToken")}`
            }
          }
        )
        const data = await res.json()
        if (res.ok) setAgent(data.data)
        else setError(data.message || "Failed to load profile")
      } catch (err) {
        setError("Failed to load profile")
      }
      setLoading(false)
    }
    fetchProfile()
  }, [])

  const openLightbox = (src, label) => setLightbox({ src, label })
  const closeLightbox = () => setLightbox(null)

  if (loading) {
    return (
      <div className="ap-container">
        <div className="ap-skeleton ap-skeleton-header" />
        <div className="ap-skeleton ap-skeleton-stats" />
        <div className="ap-skeleton ap-skeleton-card" />
      </div>
    )
  }

  if (error || !agent) {
    return (
      <div className="ap-container">
        <div className="ap-card ap-error-card">
          <p>{error || "No profile data found"}</p>
        </div>
      </div>
    )
  }

  const initials = agent.name
    ?.split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <div className="ap-container">

      {/* HEADER */}
      <div className="ap-card ap-header">
        <div className="ap-banner" />

        <div className="ap-header-body">
          <div className="ap-avatar-wrap">
            {agent.profileImage ? (
              <img
                src={agent.profileImage}
                alt="profile"
                className="ap-avatar"
                onClick={() => openLightbox(agent.profileImage, "Profile Photo")}
              />
            ) : (
              <div className="ap-avatar ap-avatar-fallback">{initials || "A"}</div>
            )}
          </div>

          <div className="ap-header-info">
            <div className="ap-header-top">
              <h2>{agent.name}</h2>
              <StatusBadge status={agent.verificationStatus} />
            </div>

            <div className="ap-contact-row">
              {agent.email && (
                <a className="ap-contact" href={`mailto:${agent.email}`}>✉️ {agent.email}</a>
              )}
              {agent.phoneNumber && (
                <a className="ap-contact" href={`tel:${agent.phoneNumber}`}>📞 {agent.phoneNumber}</a>
              )}
            </div>

            {agent.verificationStatus === "rejected" && agent.rejectionReason && (
              <p className="ap-note ap-rejection-note">Reason: {agent.rejectionReason}</p>
            )}
            {agent.verificationStatus === "pending" && (
              <p className="ap-note ap-pending-note">Your documents are under review by admin.</p>
            )}
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="ap-stats-grid">
        <div className="ap-stat-card">
          <h3>{agent.totalDeliveries ?? 0}</h3>
          <p className="ap-stat-label">Deliveries</p>
        </div>
        <div className="ap-stat-card">
          <h3>{agent.rating ? agent.rating.toFixed(1) : "—"} <span className="ap-star">★</span></h3>
          <p className="ap-stat-label">Rating</p>
        </div>
        <div className="ap-stat-card">
          <h3>₹{agent.earnings ?? 0}</h3>
          <p className="ap-stat-label">Earnings</p>
        </div>
        <div className="ap-stat-card">
          <h3>{agent.totalCancelledOrders ?? 0}</h3>
          <p className="ap-stat-label">Cancelled</p>
        </div>
      </div>

      {/* VEHICLE */}
      <div className="ap-card">
        <h3 className="ap-section-title">Vehicle details</h3>
        <Row label="Type" value={agent.vehicle?.type} />
        <Row label="Number plate" value={agent.vehicle?.numberPlate} />
        <div className="ap-doc-grid">
          <DocThumb src={agent.vehicle?.image} label="Vehicle photo" onClick={openLightbox} />
          <DocThumb src={agent.vehicle?.rcImage} label="RC" onClick={openLightbox} />
          <DocThumb src={agent.vehicle?.insuranceImage} label="Insurance" onClick={openLightbox} />
        </div>
      </div>

      {/* LICENCE */}
      <div className="ap-card">
        <h3 className="ap-section-title">Driving licence</h3>
        <Row label="Number" value={agent.drivingLicence?.number} />
        <div className="ap-doc-grid">
          <DocThumb src={agent.drivingLicence?.image} label="Front" onClick={openLightbox} />
          <DocThumb src={agent.drivingLicence?.imageBack} label="Back" onClick={openLightbox} />
        </div>
      </div>

      {/* IDENTITY */}
      {(agent.aadhar?.number || agent.panCard?.number) && (
        <div className="ap-card">
          <h3 className="ap-section-title">Identity</h3>

          {agent.aadhar?.number && (
            <>
              <Row label="Aadhar" value={agent.aadhar.number} />
              <div className="ap-doc-grid">
                <DocThumb src={agent.aadhar.imageFront} label="Front" onClick={openLightbox} />
                <DocThumb src={agent.aadhar.imageBack} label="Back" onClick={openLightbox} />
              </div>
            </>
          )}

          {agent.panCard?.number && (
            <>
              <Row label="PAN" value={agent.panCard.number} />
              <div className="ap-doc-grid">
                <DocThumb src={agent.panCard.image} label="PAN card" onClick={openLightbox} />
              </div>
            </>
          )}
        </div>
      )}

      {/* ADDRESS */}
      {(agent.address?.street || agent.address?.city) && (
        <div className="ap-card">
          <h3 className="ap-section-title">Address</h3>
          <p className="ap-plain-text">
            {[agent.address?.street, agent.address?.area, agent.address?.city, agent.address?.pincode]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      )}

      {/* EMERGENCY CONTACT */}
      {agent.emergencyContact?.name && (
        <div className="ap-card">
          <h3 className="ap-section-title">Emergency contact</h3>
          <Row label="Name" value={agent.emergencyContact.name} />
          <Row label="Phone" value={agent.emergencyContact.phoneNumber} />
          {agent.emergencyContact.relation && (
            <Row label="Relation" value={agent.emergencyContact.relation} />
          )}
        </div>
      )}

      {/* LIGHTBOX */}
      {lightbox && (
        <div className="ap-lightbox" onClick={closeLightbox}>
          <div className="ap-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button className="ap-lightbox-close" onClick={closeLightbox} aria-label="Close">✕</button>
            <img src={lightbox.src} alt={lightbox.label} />
            <p>{lightbox.label}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default AgentProfile