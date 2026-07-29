import React, { useEffect, useState } from "react"
import "./AgentProfile.css"

function AgentProfile() {
  const [agent, setAgent] = useState(null)
  const [loading, setLoading] = useState(true)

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

        if (res.ok) {
          setAgent(data.data)
        } else {
          alert(data.message)
        }
      } catch (err) {
        alert("Failed to load profile")
      }

      setLoading(false)
    }

    fetchProfile()
  }, [])

  if (loading) return <p className="ap-loading">Loading...</p>

  if (!agent) return <p className="ap-error">No profile data</p>

  return (
    <div className="ap-container">

      {/* PROFILE HEADER */}
      <div className="ap-card ap-header">
        <img src={agent.profileImage} alt="profile" />

        <div>
          <h2>{agent.name}</h2>
          <p>{agent.email}</p>
          <p>{agent.phoneNumber}</p>

          <span className={`status ${agent.verificationStatus}`}>
            {agent.verificationStatus}
          </span>
        </div>
      </div>

      {/* VEHICLE */}
      <div className="ap-card">
        <h3>Vehicle Details</h3>
        <p><b>Type:</b> {agent.vehicle?.type}</p>
        <p><b>Number Plate:</b> {agent.vehicle?.numberPlate}</p>
        {agent.vehicle?.image && (
          <img src={agent.vehicle.image} alt="vehicle" />
        )}
      </div>

      {/* LICENCE */}
      <div className="ap-card">
        <h3>Driving Licence</h3>
        <p><b>Number:</b> {agent.drivingLicence?.number}</p>

        <div className="ap-images">
          <img src={agent.drivingLicence?.image} alt="front" />
          <img src={agent.drivingLicence?.imageBack} alt="back" />
        </div>
      </div>

      {/* IDENTITY */}
      <div className="ap-card">
        <h3>Identity</h3>

        {agent.aadhar?.number && (
          <>
            <p><b>Aadhar:</b> {agent.aadhar.number}</p>
            <div className="ap-images">
              <img src={agent.aadhar.imageFront} alt="aadhar front" />
              <img src={agent.aadhar.imageBack} alt="aadhar back" />
            </div>
          </>
        )}

        {agent.panCard?.number && (
          <>
            <p><b>PAN:</b> {agent.panCard.number}</p>
            {agent.panCard.image && <img src={agent.panCard.image} alt="pan" />}
          </>
        )}
      </div>

      {/* STATS */}
      <div className="ap-card ap-stats">
        <h3>Stats</h3>

        <div className="stat-grid">
          <div>
            <p>Deliveries</p>
            <h4>{agent.totalDeliveries}</h4>
          </div>

          <div>
            <p>Rating</p>
            <h4>{agent.rating}</h4>
          </div>

          <div>
            <p>Earnings</p>
            <h4>₹ {agent.earnings}</h4>
          </div>
        </div>
      </div>

    </div>
  )
}

export default AgentProfile