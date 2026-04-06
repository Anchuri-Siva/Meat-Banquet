import React, { useEffect, useState } from "react";
import Navbar from "../../components/NavBar/Navbar";
import Axios from "axios";
import "./ProfilePage.css";
import OrderDetails from "../../components/OrderInfo/OrderDetails";

function ProfilePage() {
  const [user, setUser] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isChanged, setIsChanged] = useState(false);

  const [formData, setFormData] = useState({
    phoneNumber: "",
    street: "",
    area: "",
    city: "",
    pincode: "",
  });

  useEffect(() => { fetchUser(); }, []);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await Axios.get(
        import.meta.env.VITE_User_Info_Url,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUser(res.data);
      setFormData({
        phoneNumber: res.data.phoneNumber || "",
        street: res.data.address?.street || "",
        area: res.data.address?.area || "",
        city: res.data.address?.city || "",
        pincode: res.data.address?.pincode || "",
      });
    } catch (err) {
      console.log(err);
    }
  };

  const handleChange = (e) => {
    setIsChanged(true);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      await Axios.post(
        import.meta.env.VITE_Update_Profile_Url,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUser((prev) => ({
        ...prev,
        phoneNumber: formData.phoneNumber,
        address: { ...formData },
      }));
      setEditMode(false);
      setIsChanged(false);
    } catch (err) {
      alert("Update failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const addressString = user?.address
    ? [user.address.street, user.address.area, user.address.city, user.address.pincode]
        .filter(Boolean).join(", ")
    : null;

  return (
    <>
      <Navbar />
      <div className="prof-page">
        <div className="prof-inner">

          {/* PROFILE CARD */}
          <div className="prof-card">

            {/* AVATAR + NAME */}
            <div className="prof-avatar-row">
              <div className="prof-avatar">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="prof-name">{user?.name}</h2>
                <p className="prof-email">{user?.email}</p>
              </div>
              <button className="prof-logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </div>

            <div className="prof-divider" />

            {!editMode ? (
              <div className="prof-info-section">
                <ProfileRow
                  icon="📞"
                  label="Phone"
                  value={user?.phoneNumber}
                />
                <ProfileRow
                  icon="📍"
                  label="Address"
                  value={addressString}
                />
                <button
                  className="prof-primary-btn"
                  onClick={() => setEditMode(true)}
                >
                  Edit Profile
                </button>
              </div>
            ) : (
              <div className="prof-form-section">
                <h3 className="prof-form-title">Edit Details</h3>
                <FloatInput name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} label="Phone Number" />
                <FloatInput name="street" value={formData.street} onChange={handleChange} label="Street" />
                <FloatInput name="area" value={formData.area} onChange={handleChange} label="Area" />
                <FloatInput name="city" value={formData.city} onChange={handleChange} label="City" />
                <FloatInput name="pincode" value={formData.pincode} onChange={handleChange} label="Pincode" />
                <div className="prof-btn-row">
                  <button
                    className="prof-primary-btn"
                    disabled={!isChanged || loading}
                    onClick={handleSave}
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </button>
                  <button
                    className="prof-secondary-btn"
                    onClick={() => setEditMode(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ORDERS SECTION */}
          <div className="prof-orders-section">
            <OrderDetails />
          </div>

        </div>
      </div>
    </>
  );
}

const ProfileRow = ({ icon, label, value }) => (
  <div className="prof-row">
    <span className="prof-row-icon">{icon}</span>
    <div>
      <p className="prof-row-label">{label}</p>
      <p className="prof-row-value">{value || "Not added"}</p>
    </div>
  </div>
);

const FloatInput = ({ name, value, onChange, label }) => (
  <div className="prof-float-input">
    <input
      name={name}
      value={value}
      onChange={onChange}
      placeholder=" "
      autoComplete="off"
    />
    <label>{label}</label>
  </div>
);

export default ProfilePage;