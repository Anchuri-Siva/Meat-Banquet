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
        <div className="ap-skeleton ap-skeleton-card" />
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
            <span>{agent.email}</span>
            <span>{agent.phoneNumber}</span>
          </div>

          {agent.verificationStatus === "rejected" && agent.rejectionReason && (
            <p className="ap-rejection-note">Reason: {agent.rejectionReason}</p>
          )}
          {agent.verificationStatus === "pending" && (
            <p className="ap-pending-note">Your documents are under review by admin.</p>
          )}
        </div>
      </div>

      {/* STATS */}
      <div className="ap-stats-grid">
        <div className="ap-stat-card">
          <p className="ap-stat-label">Deliveries</p>
          <h3>{agent.totalDeliveries ?? 0}</h3>
        </div>
        <div className="ap-stat-card">
          <p className="ap-stat-label">Rating</p>
          <h3>{agent.rating ? agent.rating.toFixed(1) : "—"} ★</h3>
        </div>
        <div className="ap-stat-card">
          <p className="ap-stat-label">Earnings</p>
          <h3>₹ {agent.earnings ?? 0}</h3>
        </div>
        <div className="ap-stat-card">
          <p className="ap-stat-label">Cancelled</p>
          <h3>{agent.totalCancelledOrders ?? 0}</h3>
        </div>
      </div>

      {/* VEHICLE */}
      <div className="ap-card">
        <h3 className="ap-section-title">Vehicle Details</h3>
        <div className="ap-detail-row">
          <span className="ap-detail-label">Type</span>
          <span className="ap-detail-value">{agent.vehicle?.type || "—"}</span>
        </div>
        <div className="ap-detail-row">
          <span className="ap-detail-label">Number Plate</span>
          <span className="ap-detail-value">{agent.vehicle?.numberPlate || "—"}</span>
        </div>
        <div className="ap-doc-grid">
          <DocThumb src={agent.vehicle?.image} label="Vehicle Photo" onClick={openLightbox} />
          <DocThumb src={agent.vehicle?.rcImage} label="RC" onClick={openLightbox} />
          <DocThumb src={agent.vehicle?.insuranceImage} label="Insurance" onClick={openLightbox} />
        </div>
      </div>

      {/* LICENCE */}
      <div className="ap-card">
        <h3 className="ap-section-title">Driving Licence</h3>
        <div className="ap-detail-row">
          <span className="ap-detail-label">Number</span>
          <span className="ap-detail-value">{agent.drivingLicence?.number || "—"}</span>
        </div>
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
              <div className="ap-detail-row">
                <span className="ap-detail-label">Aadhar</span>
                <span className="ap-detail-value">{agent.aadhar.number}</span>
              </div>
              <div className="ap-doc-grid">
                <DocThumb src={agent.aadhar.imageFront} label="Front" onClick={openLightbox} />
                <DocThumb src={agent.aadhar.imageBack} label="Back" onClick={openLightbox} />
              </div>
            </>
          )}

          {agent.panCard?.number && (
            <>
              <div className="ap-detail-row">
                <span className="ap-detail-label">PAN</span>
                <span className="ap-detail-value">{agent.panCard.number}</span>
              </div>
              <div className="ap-doc-grid">
                <DocThumb src={agent.panCard.image} label="PAN Card" onClick={openLightbox} />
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
          <h3 className="ap-section-title">Emergency Contact</h3>
          <div className="ap-detail-row">
            <span className="ap-detail-label">Name</span>
            <span className="ap-detail-value">{agent.emergencyContact.name}</span>
          </div>
          <div className="ap-detail-row">
            <span className="ap-detail-label">Phone</span>
            <span className="ap-detail-value">{agent.emergencyContact.phoneNumber}</span>
          </div>
          {agent.emergencyContact.relation && (
            <div className="ap-detail-row">
              <span className="ap-detail-label">Relation</span>
              <span className="ap-detail-value">{agent.emergencyContact.relation}</span>
            </div>
          )}
        </div>
      )}

      {/* LIGHTBOX */}
      {lightbox && (
        <div className="ap-lightbox" onClick={closeLightbox}>
          <div className="ap-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button className="ap-lightbox-close" onClick={closeLightbox}>✕</button>
            <img src={lightbox.src} alt={lightbox.label} />
            <p>{lightbox.label}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default AgentProfile