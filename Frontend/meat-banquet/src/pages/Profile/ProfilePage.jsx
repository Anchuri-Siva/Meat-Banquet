import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./ProfilePage.css";
import OrderDetails from "../../components/OrderInfo/OrderDetails";

function ProfilePage() {
  const [user, setUser] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingUser, setLoadingUser] = useState(true);

  const [formData, setFormData] = useState({
    phoneNumber: "", street: "", area: "", city: "", pincode: "",
  });

  const toForm = (u) => ({
    phoneNumber: u?.phoneNumber || "",
    street: u?.address?.street || "",
    area: u?.address?.area || "",
    city: u?.address?.city || "",
    pincode: u?.address?.pincode || "",
  });

  useEffect(() => { fetchUser(); }, []);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await Axios.get(import.meta.env.VITE_User_Info_Url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.data);
      setFormData(toForm(res.data));
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingUser(false);
    }
  };

  const original = toForm(user);
  const isChanged = Object.keys(formData).some((k) => formData[k] !== original[k]);
  const phoneOk = formData.phoneNumber.length === 10;

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === "phoneNumber") value = value.replace(/\D/g, "").slice(0, 10);
    setFormData({ ...formData, [name]: value });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem("token");
      await Axios.post(import.meta.env.VITE_Update_Profile_Url, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser((prev) => ({
        ...prev,
        phoneNumber: formData.phoneNumber,
        address: { ...formData },
      }));
      setEditMode(false);
    } catch (err) {
      alert("Update failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(toForm(user));
    setEditMode(false);
  };

  const handleLogout = () => {
    if (!window.confirm("Log out of your account?")) return;
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const addressString = user?.address
    ? [user.address.street, user.address.area, user.address.city, user.address.pincode]
        .filter(Boolean).join(", ")
    : null;

  return (
    <div className="prof-page">
      <div className="prof-inner">

        {/* ── PROFILE CARD ── */}
        <div className="prof-card">
          <div className="prof-banner" />

          <div className="prof-head">
            <div className="prof-avatar">
              {loadingUser ? "" : user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="prof-head-text">
              <h2 className="prof-name">{loadingUser ? "Loading…" : user?.name}</h2>
              <p className="prof-email">{user?.email}</p>
            </div>
            <button className="prof-logout" onClick={handleLogout}>Logout</button>
          </div>

          <div className="prof-body">
            {!editMode ? (
              <>
                <div className="prof-rows">
                  <ProfileRow icon="📞" label="Phone" value={user?.phoneNumber} />
                  <ProfileRow icon="📍" label="Delivery address" value={addressString} />
                </div>
                <p className="prof-hint">
                  Saved details can be used with one tap at checkout.
                </p>
                <button className="prof-btn prof-btn--dark" onClick={() => setEditMode(true)}>
                  ✏️ Edit details
                </button>
              </>
            ) : (
              <div className="prof-form">
                <h3 className="prof-form-title">Edit details</h3>

                <Field name="phoneNumber" value={formData.phoneNumber} onChange={handleChange}
                  label="Phone number" inputMode="numeric"
                  error={formData.phoneNumber && !phoneOk ? "Enter a 10-digit number" : ""} />
                <Field name="street" value={formData.street} onChange={handleChange} label="Street" />
                <Field name="area" value={formData.area} onChange={handleChange} label="Area" />
                <div className="prof-two">
                  <Field name="city" value={formData.city} onChange={handleChange} label="City" />
                  <Field name="pincode" value={formData.pincode} onChange={handleChange}
                    label="Pincode" inputMode="numeric" />
                </div>

                <div className="prof-btn-row">
                  <button className="prof-btn prof-btn--ghost" onClick={handleCancel}>Cancel</button>
                  <button
                    className="prof-btn prof-btn--red"
                    disabled={!isChanged || saving || (formData.phoneNumber && !phoneOk)}
                    onClick={handleSave}
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── ORDERS ── */}
        <OrderDetails />

      </div>
    </div>
  );
}

const ProfileRow = ({ icon, label, value }) => (
  <div className="prof-row">
    <span className="prof-row-icon">{icon}</span>
    <div className="prof-row-text">
      <p className="prof-row-label">{label}</p>
      <p className={`prof-row-value ${value ? "" : "prof-row-value--empty"}`}>
        {value || "Not added yet"}
      </p>
    </div>
  </div>
);

const Field = ({ name, value, onChange, label, inputMode, error }) => (
  <div className="prof-field">
    <input
      name={name}
      value={value}
      onChange={onChange}
      placeholder=" "
      autoComplete="off"
      inputMode={inputMode}
      className={error ? "prof-field--error" : ""}
    />
    <label>{label}</label>
    {error && <span className="prof-error">{error}</span>}
  </div>
);

export default ProfilePage;