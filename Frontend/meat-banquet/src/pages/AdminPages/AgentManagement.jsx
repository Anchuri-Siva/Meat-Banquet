import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AgentManagement.css";

function AgentManagement() {
  const [activeTab, setActiveTab] = useState("pending");
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("adminToken");

  // ✅ FETCH AGENTS
  const fetchAgents = async () => {
    try {
      setLoading(true);
      const res = await Axios.get(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}?status=${activeTab}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setAgents(res.data.data || []);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, [activeTab]);

  // ✅ APPROVE / REJECT
  const updateStatus = async (id, status) => {
    try {
      await Axios.patch(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/${id}`,
        { verificationStatus: status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      fetchAgents();
    } catch (err) {
      console.log(err.message);
    }
  };

  // ✅ BLOCK / UNBLOCK
  const toggleBlock = async (id) => {
    try {
      await Axios.patch(
        `${import.meta.env.VITE_DELIVERY_AGENT_BASE_URL}/${id}/toggle-block`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      fetchAgents();
    } catch (err) {
      console.log(err.message);
    }
  };

  return (
    <div className="am-container">
      <h2 className="am-title">🚚 Delivery Agent Management</h2>

      {/* TABS */}
      <div className="am-tabs">
        {["pending", "approved", "rejected"].map((tab) => (
          <button
            key={tab}
            className={`am-tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading && <p className="am-loading">Loading...</p>}
      {!loading && agents.length === 0 && (
        <p className="am-empty">No agents found</p>
      )}

      <div className="am-list">
        {agents.map((a) => (
          <div className="am-card" key={a._id}>
            <div className="am-header">
              <img src={a.profileImage} alt="agent" />
              <div>
                <h3>{a.name}</h3>
                <p>{a.email}</p>
                <p>{a.phoneNumber}</p>

                <span className={`status ${a.verificationStatus}`}>
                  {a.verificationStatus}
                </span>
              </div>
            </div>

            {/* VEHICLE */}
            <div className="am-section">
              <p><b>Vehicle:</b> {a.vehicle?.type}</p>
              <p><b>Number:</b> {a.vehicle?.numberPlate}</p>
            </div>

            {/* STATS */}
            <div className="am-section">
              <p>⭐ Rating: {a.rating}</p>
              <p>📦 Deliveries: {a.totalDeliveries}</p>
              <p>💰 Earnings: ₹{a.earnings}</p>
            </div>

            {/* ACTIONS */}
            <div className="am-actions">
              {a.verificationStatus === "pending" && (
                <>
                  <button onClick={() => updateStatus(a._id, "approved")}>
                    Approve
                  </button>
                  <button onClick={() => updateStatus(a._id, "rejected")}>
                    Reject
                  </button>
                </>
              )}

              <button onClick={() => toggleBlock(a._id)}>
                {a.isActive ? "Block" : "Unblock"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AgentManagement;