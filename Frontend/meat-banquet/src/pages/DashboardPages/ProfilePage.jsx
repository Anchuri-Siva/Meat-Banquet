import React, { useState, useEffect } from "react";
import Axios from "axios";
import "./ProfilePage.css";
import Logo from '../../assets/logo.png'
function ProfilePage({ vendor }) {

  const [isEditing, setIsEditing] = useState(false);
  const [newImage, setNewImage] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const isApproved = vendor?.status === "approved";

  const [formData, setFormData] = useState({
    shopName: "",
    ownerName: "",
    phoneNumber: "",
    street: "",
    area: "",
    city: "",
    pincode: "",
    description: ""
  });

  const [originalData, setOriginalData] = useState({
    shopName: "",
    ownerName: "",
    phoneNumber: "",
    street: "",
    area: "",
    city: "",
    pincode: "",
    description: ""
  });


  // LOAD DATA FROM BACKEND

  useEffect(() => {

  if (vendor) {

    const vendorData = {

      shopName:vendor.shopName||"",
      ownerName:vendor.name||"",
      phoneNumber:vendor.phoneNumber||"",
      street:vendor.shopAddress?.street||"",
      area:vendor.shopAddress?.area||"",
      city:vendor.shopAddress?.city||"",
      pincode:vendor.shopAddress?.pincode||"",
      description:vendor.description||""

    };

    setFormData(vendorData);
    setOriginalData(vendorData);

    setPreviewImage(vendor.shopImage);

  }

}, [vendor]);


const handleImageChange = (e) => {

  const file = e.target.files[0];
  if (!file) return;
  setNewImage(file);
  setPreviewImage(URL.createObjectURL(file));

};


  // HANDLE INPUT CHANGE

  const handleChange = (e) => {

    const { name, value, type, checked } = e.target;

    // Restrict phone number to 10 digits only

    if (name === "phoneNumber") {

      if (!/^\d{0,10}$/.test(value)) return;

    }

    // Restrict pincode to 6 digits only

    if (name === "pincode") {

      if (!/^\d{0,6}$/.test(value)) return;

    }

    setFormData({

      ...formData,
      [name]: type === "checkbox" ? checked : value

    });

  };


  // SAVE PROFILE

const handleSave=async()=>{

  if (vendor.status !== "approved") {
    alert("Your profile is not approved yet");
    return;
  }

  if(!formData.shopName.trim()){
    alert("Shop name cannot be empty")
    return
  }

  if(!formData.ownerName.trim()){
    alert("Owner name cannot be empty")
    return
  }

  if(!formData.phoneNumber.trim()){
    alert("Phone number required")
    return
  }

  if(formData.phoneNumber.length!==10){
    alert("Phone number must be 10 digits")
    return
  }

  if(!formData.street.trim()){
    alert("Street cannot be empty")
    return
  }

  if(!formData.area.trim()){
    alert("Area cannot be empty")
    return
  }

  if(!formData.city.trim()){
    alert("City cannot be empty")
    return
  }

  if(!formData.pincode.trim()){
    alert("Pincode required")
    return
  }

  if(formData.pincode.length!==6){
    alert("Pincode must be 6 digits")
    return
  }

  try{

    const token=localStorage.getItem("vendorToken")

    const payload=new FormData()

    payload.append("shopName",formData.shopName)
    payload.append("name",formData.ownerName)
    payload.append("phoneNumber",formData.phoneNumber)
    payload.append("description",formData.description)

    payload.append("shopAddress[street]",formData.street)
    payload.append("shopAddress[area]",formData.area)
    payload.append("shopAddress[city]",formData.city)
    payload.append("shopAddress[pincode]",formData.pincode)

    if(newImage){
      payload.append("shopImage",newImage)
    }

    await Axios.put(import.meta.env.VITE_VENDOR_UPDATE_PROFILE_URL,
    payload,
    {
      headers:{
      Authorization:`Bearer ${token}`,
      "Content-Type":"multipart/form-data"
    }
    }
    )

    alert("Profile updated successfully")

    setOriginalData(formData)
    setNewImage(null)
    setIsEditing(false)

    }catch(error){

  console.log(error)

  }

}


  // CANCEL EDITING

  const handleCancel = () => {

    setFormData(originalData)
    setPreviewImage(vendor.shopImage || null)
    setNewImage(null)
    setIsEditing(false)

  };

  const isChanged = JSON.stringify(formData) !== JSON.stringify(originalData) || newImage;


  if (!vendor) return null;


  return (

    <div className="profile-container">

      <h2>Vendor Profile</h2>

      <div className="profile-card">

        {/* IMAGE */}

      <div className="profile-left">
        <div className="profile-image-wrapper">

          <img
            src={previewImage || Logo}
            alt="shop"
            className="profile-image"
          />

          {
            isEditing && (
            <label className="image-edit-btn">
              Edit Image
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              hidden
            />
            </label>
          )
          }

          </div>

        </div>
        {/* DETAILS */}

        <div className="profile-right">

          <label>Shop Name</label>

          <input
            name="shopName"
            value={formData.shopName}
            disabled={!isEditing}
            onChange={handleChange}
          />


          <label>Owner Name</label>

          <input
            name="ownerName"
            value={formData.ownerName}
            disabled={!isEditing}
            onChange={handleChange}
          />


          <label>Phone Number</label>

          <input
            name="phoneNumber"
            value={formData.phoneNumber}
            disabled={!isEditing}
            onChange={handleChange}
          />


          {/* SHOP ADDRESS SECTION */}

          <h3 className="address-heading">Shop Address</h3>


          <label>Street</label>

          <input
            name="street"
            value={formData.street}
            disabled={!isEditing}
            onChange={handleChange}
          />


          <label>Area</label>

          <input
            name="area"
            value={formData.area}
            disabled={!isEditing}
            onChange={handleChange}
          />


          <label>City</label>

          <input
            name="city"
            value={formData.city}
            disabled={!isEditing}
            onChange={handleChange}
          />


          <label>Pincode</label>

          <input
            name="pincode"
            value={formData.pincode}
            disabled={!isEditing}
            onChange={handleChange}
          />


          <label>Description</label>

          <textarea
            name="description"
            value={formData.description}
            disabled={!isEditing}
            onChange={handleChange}
          />


          {/* RETURN POLICY */}

          <div className="return-policy">

            <label>Accept Returns</label>

            <div className={vendor.returnPolicy ? "policy-yes" : "policy-no"}>

              {vendor.returnPolicy ? "YES" : "NO"}

            </div>

          </div>


          {/* BUTTONS */}

         {isApproved ? (
            isEditing ? (
              <div className="profile-buttons">

                <button
                  className="save-btn"
                  onClick={handleSave}
                  disabled={!isChanged}
                >
                  Save Changes
                </button>

                <button
                  className="cancel-btn"
                  onClick={handleCancel}
                >
                  Cancel
                </button>

              </div>
            ) : (
              <button
                className="edit-btn"
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </button>
            )
          ) : (
            <div className="not-approved-msg">
              Profile editing is disabled until admin approval
            </div>
          )}
        </div>

      </div>

    </div>

  );

}

export default ProfilePage;


