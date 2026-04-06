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

  useEffect(() => {
    fetchUser();
  }, []);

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

  return (
    <>
      <Navbar />

      <div className="pp-wrapper">
        <div className="pp-card">
          
          {/* HEADER */}
          <div className="pp-header">
            <div>
              <h2>{user?.name}</h2>
              <p>{user?.email}</p>
            </div>

            <button className="pp-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>

          {/* BODY */}
          {!editMode ? (
            <div className="pp-info">
              <Info label="Phone" value={user?.phoneNumber} />
              <Info
                label="Address"
                value={
                  user?.address
                    ? `${user.address.street || ""}, ${user.address.area || ""}, ${user.address.city || ""} - ${user.address.pincode || ""}`
                    : "Not added"
                }
              />

              <button
                className="pp-btn-primary"
                onClick={() => setEditMode(true)}
              >
                Edit Profile
              </button>
            </div>
          ) : (
            <div className="pp-form">
              <Input name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} label="Phone" />
              <Input name="street" value={formData.street} onChange={handleChange} label="Street" />
              <Input name="area" value={formData.area} onChange={handleChange} label="Area" />
              <Input name="city" value={formData.city} onChange={handleChange} label="City" />
              <Input name="pincode" value={formData.pincode} onChange={handleChange} label="Pincode" />

              <div className="pp-btn-row">
                <button
                  className="pp-btn-primary"
                  disabled={!isChanged || loading}
                  onClick={handleSave}
                >
                  {loading ? "Saving..." : "Save"}
                </button>

                <button
                  className="pp-btn-secondary"
                  onClick={() => setEditMode(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <OrderDetails />
    </>
  );
}

const Info = ({ label, value }) => (
  <div className="pp-info-row">
    <span>{label}</span>
    <p>{value || "Not added"}</p>
  </div>
);

const Input = ({ name, value, onChange, label }) => (
  <div className="pp-input">
    <input name={name} value={value} onChange={onChange} placeholder=" " />
    <label>{label}</label>
  </div>
);

export default ProfilePage;