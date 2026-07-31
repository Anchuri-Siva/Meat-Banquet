import React, { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./DeliveryAgentDashboard.css";

function DeliveryAgentNavbar() {
  const navigate = useNavigate();
  const [status, setStatus] = useState(null); // offline | idle | assigned | delivering
  const [toggling, setToggling] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [agent, setAgent] = useState(null);
  const menuRef = useRef(null);

  const authHeader = {
    Authorization: `Bearer ${localStorage.getItem("deliveryToken")}`
  };

  useEffect(() => {
    const fetchMe = async () => {
      try {
        const res = await fetch(
          import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/me",
          { headers: authHeader }
        );
        const data = await res.json();
        if (res.ok) {
          setAgent(data.data);
          setStatus(data.data.status);
        }
      } catch (err) {
        console.log("Could not load agent status");
      }
    };
    fetchMe();
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const toggleOnline = async () => {
    if (status === "assigned" || status === "delivering") {
      alert("You can't go offline while on an active delivery.");
      return;
    }
    setToggling(true);
    try {
      const res = await fetch(
        import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/toggle-online",
        { method: "PATCH", headers: authHeader }
      );
      const data = await res.json();
      if (res.ok) {
        setStatus(data.agent.status);
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert("Could not update status");
    }
    setToggling(false);
  };

  const handleLogout = async () => {
    if (status === "assigned" || status === "delivering") {
      const proceed = window.confirm(
        "You still have an active delivery. Logging out won't change your status. Continue?"
      );
      if (!proceed) return;
    } else {
      // unconditional now — no need to infer direction from stale client state
      try {
        await fetch(
          import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/go-offline",
          { method: "PATCH", headers: authHeader }
        );
      } catch (err) {}
    }

    localStorage.removeItem("deliveryToken");
    window.location.href = "/delivery-agent/login";
  };

  const isOnline = status && status !== "offline";
  const statusLabel =
    status === null ? "…" : !isOnline ? "Offline" : status === "idle" ? "Online" : status === "assigned" ? "Assigned" : "Delivering";

  return (
    <div className="admin-navbar da-navbar">
      <div className="nav-left">
        <span className="da-logo-dot" />
        <h2 className="desktop-title">
          Meat Banquet <span className="da-title-accent">| Delivery Agent</span>
        </h2>
        <h2 className="mobile-title">Delivery Agent</h2>
      </div>

      <div className="nav-right">
        <button
          className={`da-status-pill ${isOnline ? "online" : "offline"} ${toggling ? "toggling" : ""}`}
          onClick={toggleOnline}
          disabled={toggling || status === null}
          title={isOnline ? "Tap to go offline" : "Tap to go online"}
        >
          <span className="da-status-dot" />
          <span className="da-status-label">{statusLabel}</span>
        </button>

        <div className="da-avatar-menu" ref={menuRef}>
          <button className="da-avatar-btn" onClick={() => setMenuOpen((v) => !v)}>
            {agent?.profileImage ? (
              <img src={agent.profileImage} alt="profile" className="da-avatar-img" />
            ) : (
              <span className="da-avatar-fallback">{agent?.name?.[0]?.toUpperCase() || "A"}</span>
            )}
          </button>

          {menuOpen && (
            <div className="da-dropdown">
              <p className="da-dropdown-name">{agent?.name || "Agent"}</p>
              <button className="da-dropdown-logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DeliveryAgentNavbar;