import React, { useEffect, useState } from 'react'
import Navbar from '../../components/NavBar/Navbar'
import Axios from 'axios'
import './ProfilePage.css'
import OrderDetails from '../../components/OrderInfo/OrderDetails'
function ProfilePage() {
    const [user,setUser] = useState(null)
    const [editMode,setEditMode] = useState(false)
    const [formData,setFormData] = useState({
        phoneNumber:"",
        street:"",
        area:"",
        city:"",
        pincode:""
    })
    const [isChanged,setIsChanged] = useState(false)

    useEffect(()=>{
        const fetchUser = async ()=>{
            try{
                const token = localStorage.getItem("token")
                const response = await Axios.get(
                    import.meta.env.VITE_User_Info_Url,
                    {headers:{Authorization:`Bearer ${token}`}}
                )
                setUser(response.data)
                setFormData({
                    phoneNumber:response.data.phoneNumber || "",
                    street:response.data.address?.street || "",
                    area:response.data.address?.area || "",
                    city:response.data.address?.city || "",
                    pincode:response.data.address?.pincode || ""
                })
            }catch(error){
                console.log(error.message)
            }
        }
        fetchUser()
    },[])

    const handleChange = (e)=>{
        const {name,value} = e.target
        setFormData(prev=>{
            const updated = {...prev,[name]:value}
            setIsChanged(true)
            return updated
        })
    }

    const handleSave = async ()=>{
        try{
            const token = localStorage.getItem("token")
            await Axios.post(import.meta.env.VITE_Update_Profile_Url,formData,{headers:{Authorization:`Bearer ${token}`}})
             setUser(prev=>({
                            ...prev,
                            phoneNumber:formData.phoneNumber,
                            address:{
                                street:formData.street,
                                area:formData.area,
                                city:formData.city,
                                pincode:formData.pincode
                            }
                        }))
            setEditMode(false)
            setIsChanged(false)
            alert("Profile updated successfully")
        }catch(error){
            alert(error.response?.data?.message || "Something went wrong")
        }
    }

    return(
        <>
            <Navbar/>
            <div className="profile-container">
                <h1>Personal Info</h1>
                {user && (
                    <div className="profile-card">
                        <p><strong>Name:</strong> {user.name}</p>
                        <p><strong>Email:</strong> {user.email}</p>

                        {!editMode ? (
                            <>
                                <p><strong>Phone:</strong> {user.phoneNumber || "Not added"}</p>
                                <p>
                                    <strong>Address:</strong>{" "}
                                    {
                                        user.address?.street ||user.address?.area ||user.address?.city ||user.address?.pincode
                                        ? `${user.address?.street || ""}, ${user.address?.area || ""}, ${user.address?.city || ""} - ${user.address?.pincode || ""}`
                                        : "Not added"
                                    }
                                    </p>
                                <button
                                    className="edit-btn"
                                    onClick={()=>setEditMode(true)}
                                >
                                    Edit Profile
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="floating-input">
                                    <input
                                        name="phoneNumber"
                                        value={formData.phoneNumber}
                                        onChange={(e)=>{
                                                        const value=e.target.value.replace(/\D/g,"")
                                                        if(value.length<=10){
                                                            handleChange({target:{name:"phoneNumber",value}
                                                        })}}}
                                        placeholder=" "
                                    />
                                    <label>Phone Number</label>
                                </div>

                                <div className="floating-input">
                                    <input
                                        name="street"
                                        value={formData.street}
                                        onChange={handleChange}
                                        placeholder=" "
                                    />
                                    <label>Street</label>
                                </div>

                                <div className="floating-input">
                                    <input
                                        name="area"
                                        value={formData.area}
                                        onChange={handleChange}
                                        placeholder=" "
                                    />
                                    <label>Area</label>
                                </div>

                                <div className="floating-input">
                                    <input
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        placeholder=" "
                                    />
                                    <label>City</label>
                                </div>

                                <div className="floating-input">
                                    <input
                                        name="pincode"
                                        value={formData.pincode}
                                        onChange={(e)=>{
                                                        const value=e.target.value.replace(/\D/g,"")
                                                        if(value.length<=6){
                                                            handleChange({target:{name:"pincode",value}
                                                        })}}}
                                        placeholder=" "
                                    />
                                    <label>Pincode</label>
                                </div>

                                <button
                                    className={`save-btn ${!isChanged ? "disabled-btn" : ""}`}
                                    onClick={handleSave}
                                    disabled={!isChanged}
                                >
                                    Save Changes
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
            <OrderDetails/>
        </>
    )
}

export default ProfilePage