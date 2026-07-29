import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./AgentManagement.css";

const TAB_LABELS = {
  pending: "Waiting For Approval",
  approved: "Delivery Agents",
  rejected: "Blocked Agents"
};

function AgentManagement() {
  const [activeTab, setActiveTab] = useState("pending");
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedAgent, setSelectedAgent] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [editAgent, setEditAgent] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem("adminToken");
  const baseUrl = import.meta.env.VITE_DELIVERY_AGENT_BASE_URL;

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const res = await Axios.get(`${baseUrl}?status=${activeTab}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAgents(res.data.data || []);
    } catch (err) {
      console.log(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAgents(); }, [activeTab]);

  const updateStatus = async (id, status) => {
    try {
      await Axios.patch(`${baseUrl}/${id}`, { verificationStatus: status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAgents();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update status");
    }
  };

  const toggleBlock = async (agent) => {
    const aboutToBlock = agent.isActive;
    const confirmMsg = aboutToBlock
      ? `Block ${agent.name}? They won't be able to log in or accept orders until unblocked.`
      : `Unblock ${agent.name}? They will be able to log in and accept orders again.`;

    if (!window.confirm(confirmMsg)) return;

    try {
      await Axios.patch(`${baseUrl}/${agent._id}/toggle-block`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchAgents();
      if (selectedAgent?._id === agent._id) {
        setSelectedAgent(prev => ({ ...prev, isActive: !prev.isActive }));
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update block status");
    }
  };

  const openDetails = async (id) => {
    try {
      setDetailsLoading(true);
      const res = await Axios.get(`${baseUrl}/${id}/details`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedAgent(res.data.data);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to load agent details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const openEdit = (agent) => {
    setEditAgent(agent);
    setEditForm({
      name: agent.name || "",
      phoneNumber: agent.phoneNumber || "",
      dateOfBirth: agent.dateOfBirth ? agent.dateOfBirth.slice(0, 10) : "",
      gender: agent.gender || "",
      street: agent.address?.street || "",
      area: agent.address?.area || "",
      city: agent.address?.city || "",
      pincode: agent.address?.pincode || "",
      emergencyName: agent.emergencyContact?.name || "",
      emergencyPhone: agent.emergencyContact?.phoneNumber || "",
      emergencyRelation: agent.emergencyContact?.relation || "",
      vehicleType: agent.vehicle?.type || "bike",
      vehicleNumberPlate: agent.vehicle?.numberPlate || "",
      drivingLicenceNumber: agent.drivingLicence?.number || "",
      accountHolderName: agent.bankDetails?.accountHolderName || "",
      accountNumber: agent.bankDetails?.accountNumber || "",
      ifscCode: agent.bankDetails?.ifscCode || "",
      upiId: agent.bankDetails?.upiId || ""
    });
  };

  const setEF = (k, v) => setEditForm(p => ({ ...p, [k]: v }));

  const saveEdit = async () => {
    try {
      setSaving(true);
      const payload = {
        name: editForm.name,
        phoneNumber: editForm.phoneNumber,
        dateOfBirth: editForm.dateOfBirth,
        gender: editForm.gender,
        address: {
          street: editForm.street,
          area: editForm.area,
          city: editForm.city,
          pincode: editForm.pincode
        },
        emergencyContact: {
          name: editForm.emergencyName,
          phoneNumber: editForm.emergencyPhone,
          relation: editForm.emergencyRelation
        },
        vehicle: {
          type: editForm.vehicleType,
          numberPlate: editForm.vehicleNumberPlate
        },
        drivingLicenceNumber: editForm.drivingLicenceNumber,
        bankDetails: {
          accountHolderName: editForm.accountHolderName,
          accountNumber: editForm.accountNumber,
          ifscCode: editForm.ifscCode,
          upiId: editForm.upiId
        }
      };

      await Axios.put(`${baseUrl}/${editAgent._id}/update`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setEditAgent(null);
      fetchAgents();
      if (selectedAgent?._id === editAgent._id) {
        openDetails(editAgent._id);
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="am-container">
      <h2 className="am-title">🚚 Delivery Agent Management</h2>

      <div className="am-tabs">
        {["pending", "approved", "rejected"].map((tab) => (
          <button
            key={tab}
            className={`am-tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>

      {loading && <p className="am-loading">Loading...</p>}
      {!loading && agents.length === 0 && <p className="am-empty">No agents found</p>}

      <div className="am-list">
        {agents.map((a) => (
          <div className="am-card" key={a._id}>
            <div className="am-header">
              <img src={a.profileImage} alt="agent" />
              <div className="am-header-info">
                <h3>{a.name}</h3>
                <p>{a.email}</p>
                <p>{a.phoneNumber}</p>
                <div className="am-badges">
                  <span className={`status ${a.verificationStatus}`}>{a.verificationStatus}</span>
                  <span className={`online-dot ${a.isOnline ? "online" : "offline"}`}>
                    {a.isOnline ? "🟢 Online" : "⚪ Offline"}
                  </span>
                </div>
              </div>
            </div>

            <div className="am-section">
              <p><b>Vehicle:</b> {a.vehicle?.type} · {a.vehicle?.numberPlate || "—"}</p>
            </div>

            <div className="am-section am-stats-row">
              <span>⭐ {a.rating?.toFixed?.(1) ?? a.rating}</span>
              <span>📦 {a.totalDeliveries} total</span>
              <span>📅 {a.todayOrderCount} today</span>
              <span>💰 ₹{a.earnings}</span>
            </div>

            <div className="am-actions">
              {a.verificationStatus === "pending" && (
                <>
                  <button className="am-btn am-btn-approve" onClick={() => updateStatus(a._id, "approved")}>
                    Approve
                  </button>
                  <button className="am-btn am-btn-reject" onClick={() => updateStatus(a._id, "rejected")}>
                    Reject
                  </button>
                </>
              )}

              <button className="am-btn am-btn-view" onClick={() => openDetails(a._id)}>
                View Details
              </button>

              {a.verificationStatus === "approved" && (
                <button className="am-btn am-btn-edit" onClick={() => openEdit(a)}>
                  Edit
                </button>
              )}

              <button className="am-btn am-btn-block-sm" onClick={() => toggleBlock(a)}>
                {a.isActive ? "Block" : "Unblock"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ── DETAILS MODAL ── */}
      {(selectedAgent || detailsLoading) && (
        <div className="am-modal-overlay" onClick={() => setSelectedAgent(null)}>
          <div className="am-modal" onClick={e => e.stopPropagation()}>
            <div className="am-modal-header">
              <h3>📋 Agent Details</h3>
              <button className="am-modal-close" onClick={() => setSelectedAgent(null)}>✕</button>
            </div>

            {detailsLoading && <p className="am-loading">Loading details...</p>}

            {selectedAgent && !detailsLoading && (
              <div className="am-modal-body">

                <div className="am-detail-photo-row">
                  <img src={selectedAgent.profileImage} alt="profile" className="am-detail-photo" />
                  <div>
                    <h3>{selectedAgent.name}</h3>
                    <span className={`status ${selectedAgent.verificationStatus}`}>
                      {selectedAgent.verificationStatus}
                    </span>
                    <span className={`online-dot ${selectedAgent.isOnline ? "online" : "offline"}`}>
                      {selectedAgent.isOnline ? "🟢 Online" : "⚪ Offline"}
                    </span>
                  </div>
                </div>

                <p className="am-section-label">Basic Info</p>
                <div className="am-detail-grid">
                  <div><b>Email</b><span>{selectedAgent.email}</span></div>
                  <div><b>Phone</b><span>{selectedAgent.phoneNumber}</span></div>
                  <div><b>DOB</b><span>{selectedAgent.dateOfBirth ? new Date(selectedAgent.dateOfBirth).toLocaleDateString("en-GB") : "—"}</span></div>
                  <div><b>Gender</b><span>{selectedAgent.gender || "—"}</span></div>
                  <div><b>Joined</b><span>{new Date(selectedAgent.joiningDate || selectedAgent.createdAt).toLocaleDateString("en-GB")}</span></div>
                </div>

                <p className="am-section-label">Address</p>
                <div className="am-detail-grid">
                  <div><b>Street</b><span>{selectedAgent.address?.street || "—"}</span></div>
                  <div><b>Area</b><span>{selectedAgent.address?.area || "—"}</span></div>
                  <div><b>City</b><span>{selectedAgent.address?.city || "—"}</span></div>
                  <div><b>Pincode</b><span>{selectedAgent.address?.pincode || "—"}</span></div>
                </div>

                <p className="am-section-label">Emergency Contact</p>
                <div className="am-detail-grid">
                  <div><b>Name</b><span>{selectedAgent.emergencyContact?.name || "—"}</span></div>
                  <div><b>Phone</b><span>{selectedAgent.emergencyContact?.phoneNumber || "—"}</span></div>
                  <div><b>Relation</b><span>{selectedAgent.emergencyContact?.relation || "—"}</span></div>
                </div>

                <p className="am-section-label">Vehicle</p>
                <div className="am-detail-grid">
                  <div><b>Type</b><span>{selectedAgent.vehicle?.type}</span></div>
                  <div><b>Number Plate</b><span>{selectedAgent.vehicle?.numberPlate || "—"}</span></div>
                </div>
                {selectedAgent.vehicle?.image && (
                  <img src={selectedAgent.vehicle.image} alt="vehicle" className="am-doc-img" />
                )}

                <p className="am-section-label">Driving Licence</p>
                <div className="am-detail-grid">
                  <div><b>Number</b><span>{selectedAgent.drivingLicence?.number || "—"}</span></div>
                </div>
                <div className="am-doc-row">
                  {selectedAgent.drivingLicence?.image && (
                    <img src={selectedAgent.drivingLicence.image} alt="licence front" className="am-doc-img" />
                  )}
                  {selectedAgent.drivingLicence?.imageBack && (
                    <img src={selectedAgent.drivingLicence.imageBack} alt="licence back" className="am-doc-img" />
                  )}
                </div>

                {selectedAgent.aadhar?.number && (
                  <>
                    <p className="am-section-label">Aadhar</p>
                    <div className="am-detail-grid">
                      <div><b>Number</b><span>{selectedAgent.aadhar.number}</span></div>
                    </div>
                    <div className="am-doc-row">
                      {selectedAgent.aadhar.imageFront && <img src={selectedAgent.aadhar.imageFront} alt="aadhar front" className="am-doc-img" />}
                      {selectedAgent.aadhar.imageBack && <img src={selectedAgent.aadhar.imageBack} alt="aadhar back" className="am-doc-img" />}
                    </div>
                  </>
                )}

                {selectedAgent.panCard?.number && (
                  <>
                    <p className="am-section-label">PAN Card</p>
                    <div className="am-detail-grid">
                      <div><b>Number</b><span>{selectedAgent.panCard.number}</span></div>
                    </div>
                    {selectedAgent.panCard.image && (
                      <img src={selectedAgent.panCard.image} alt="pan" className="am-doc-img" />
                    )}
                  </>
                )}

                <p className="am-section-label">Bank Details</p>
                <div className="am-detail-grid">
                  <div><b>Holder</b><span>{selectedAgent.bankDetails?.accountHolderName || "—"}</span></div>
                  <div><b>Account No.</b><span>{selectedAgent.bankDetails?.accountNumber || "—"}</span></div>
                  <div><b>IFSC</b><span>{selectedAgent.bankDetails?.ifscCode || "—"}</span></div>
                  <div><b>UPI</b><span>{selectedAgent.bankDetails?.upiId || "—"}</span></div>
                </div>

                <p className="am-section-label">Performance</p>
                <div className="am-detail-grid">
                  <div><b>Rating</b><span>⭐ {selectedAgent.rating}</span></div>
                  <div><b>Total Deliveries</b><span>{selectedAgent.totalDeliveries}</span></div>
                  <div><b>Today's Orders</b><span>{selectedAgent.todayOrderCount}</span></div>
                  <div><b>Cancelled</b><span>{selectedAgent.totalCancelledOrders}</span></div>
                  <div><b>Earnings</b><span>₹{selectedAgent.earnings}</span></div>
                </div>

                <div className="am-modal-footer">
                  <button className="am-btn am-btn-edit" onClick={() => { setSelectedAgent(null); openEdit(selectedAgent); }}>
                    ✏️ Edit Details
                  </button>
                  <button className="am-btn am-btn-block-sm" onClick={() => toggleBlock(selectedAgent)}>
                    {selectedAgent.isActive ? "Block" : "Unblock"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── EDIT MODAL (admin only) ── */}
      {editAgent && (
        <div className="am-modal-overlay" onClick={() => setEditAgent(null)}>
          <div className="am-modal" onClick={e => e.stopPropagation()}>
            <div className="am-modal-header">
              <h3>✏️ Edit — {editAgent.name}</h3>
              <button className="am-modal-close" onClick={() => setEditAgent(null)}>✕</button>
            </div>

            <div className="am-modal-body">
              <p className="am-section-label">Basic Info</p>
              <div className="am-form-grid">
                <div className="am-field"><label>Name</label><input value={editForm.name} onChange={e => setEF("name", e.target.value)} /></div>
                <div className="am-field"><label>Phone</label><input value={editForm.phoneNumber} onChange={e => setEF("phoneNumber", e.target.value)} /></div>
                <div className="am-field"><label>DOB</label><input type="date" value={editForm.dateOfBirth} onChange={e => setEF("dateOfBirth", e.target.value)} /></div>
                <div className="am-field">
                  <label>Gender</label>
                  <select value={editForm.gender} onChange={e => setEF("gender", e.target.value)}>
                    <option value="">—</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <p className="am-section-label">Address</p>
              <div className="am-form-grid">
                <div className="am-field"><label>Street</label><input value={editForm.street} onChange={e => setEF("street", e.target.value)} /></div>
                <div className="am-field"><label>Area</label><input value={editForm.area} onChange={e => setEF("area", e.target.value)} /></div>
                <div className="am-field"><label>City</label><input value={editForm.city} onChange={e => setEF("city", e.target.value)} /></div>
                <div className="am-field"><label>Pincode</label><input value={editForm.pincode} onChange={e => setEF("pincode", e.target.value)} /></div>
              </div>

              <p className="am-section-label">Emergency Contact</p>
              <div className="am-form-grid">
                <div className="am-field"><label>Name</label><input value={editForm.emergencyName} onChange={e => setEF("emergencyName", e.target.value)} /></div>
                <div className="am-field"><label>Phone</label><input value={editForm.emergencyPhone} onChange={e => setEF("emergencyPhone", e.target.value)} /></div>
                <div className="am-field"><label>Relation</label><input value={editForm.emergencyRelation} onChange={e => setEF("emergencyRelation", e.target.value)} /></div>
              </div>

              <p className="am-section-label">Vehicle</p>
              <div className="am-form-grid">
                <div className="am-field">
                  <label>Type</label>
                  <select value={editForm.vehicleType} onChange={e => setEF("vehicleType", e.target.value)}>
                    <option value="bike">Bike</option>
                    <option value="scooter">Scooter</option>
                    <option value="bicycle">Bicycle</option>
                    <option value="cycle">Cycle</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="am-field"><label>Number Plate</label><input value={editForm.vehicleNumberPlate} onChange={e => setEF("vehicleNumberPlate", e.target.value)} /></div>
                <div className="am-field vm-field-full"><label>Driving Licence No.</label><input value={editForm.drivingLicenceNumber} onChange={e => setEF("drivingLicenceNumber", e.target.value)} /></div>
              </div>

              <p className="am-section-label">Bank Details</p>
              <div className="am-form-grid">
                <div className="am-field"><label>Account Holder</label><input value={editForm.accountHolderName} onChange={e => setEF("accountHolderName", e.target.value)} /></div>
                <div className="am-field"><label>Account Number</label><input value={editForm.accountNumber} onChange={e => setEF("accountNumber", e.target.value)} /></div>
                <div className="am-field"><label>IFSC</label><input value={editForm.ifscCode} onChange={e => setEF("ifscCode", e.target.value)} /></div>
                <div className="am-field"><label>UPI ID</label><input value={editForm.upiId} onChange={e => setEF("upiId", e.target.value)} /></div>
              </div>
            </div>

            <div className="am-modal-footer">
              <button className="am-btn am-btn-ghost" onClick={() => setEditAgent(null)}>Cancel</button>
              <button className="am-btn am-btn-approve" onClick={saveEdit} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AgentManagement;