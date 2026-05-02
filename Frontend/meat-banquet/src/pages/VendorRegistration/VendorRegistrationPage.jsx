import { useState, useRef } from "react"
import "./VendorRegistrationPage.css"
import Axios from "axios"
import { Link, useNavigate } from "react-router-dom"
import Navbar from "../../components/NavBar/Navbar"

function VendorRegistrationPage() {

  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [showPassword, setShowPassword] = useState(false)
  const [isChecked, setIsChecked] = useState(false)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    name: "",
    shopName: "",
    email: "",
    phoneNumber: "",
    password: "",
    shopImage: null,
    description: "",
    shopStreet: "",
    shopArea: "",
    shopCity: "",
    shopPincode: "",
    homeStreet: "",
    homeArea: "",
    homeCity: "",
    homePincode: ""
  })

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.phoneNumber.length !== 10) {
      return alert("Phone number must be 10 digits")
    }

    try {
      setLoading(true)

      const data = new FormData()
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key])
      })

      const response = await Axios.post(
        import.meta.env.VITE_Vendor_Register_Url,
        data,
        { headers: { "Content-Type": "multipart/form-data" } }
      )

      if (response.data.token) {
        localStorage.setItem("vendorToken", response.data.token)
        localStorage.setItem("vendorStatus", response.data.vendor.status)
      }

      alert("Registration submitted. Waiting for approval.")
      navigate("/vendor/login")

    } catch (error) {
      alert(error.response?.data?.message || "Registration failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Navbar />

      <div className="vr-container">

        <div className="vr-card">

          <h1 className="vr-brand">Meat Banquet</h1>
          <h2>Vendor Registration</h2>

          <form onSubmit={handleSubmit}>

            {/* BASIC INFO */}
            <div className="vr-section">
              <h3>Basic Info</h3>

              <div className="vr-input-group">
                <input type="text" placeholder=" " required
                  value={formData.name}
                  onChange={(e)=>setFormData({...formData,name:e.target.value})}/>
                <label>Full Name</label>
              </div>

              <div className="vr-input-group">
                <input type="text" placeholder=" " required
                  value={formData.shopName}
                  onChange={(e)=>setFormData({...formData,shopName:e.target.value})}/>
                <label>Shop Name</label>
              </div>

              <div className="vr-input-group">
                <input type="email" placeholder=" " required
                  value={formData.email}
                  onChange={(e)=>setFormData({...formData,email:e.target.value})}/>
                <label>Email</label>
              </div>

              <div className="vr-input-group">
                <input type="text" maxLength="10" placeholder=" " required
                  value={formData.phoneNumber}
                  onChange={(e)=>{
                    if(/^\d*$/.test(e.target.value)){
                      setFormData({...formData,phoneNumber:e.target.value})
                    }
                  }}/>
                <label>Phone Number</label>
              </div>

              <div className="vr-input-group">
                <input type={showPassword ? "text" : "password"} placeholder=" " required
                  value={formData.password}
                  onChange={(e)=>setFormData({...formData,password:e.target.value})}/>
                <label>Password</label>
              </div>

              <div className="vr-show">
                <input type="checkbox" id="showPass"
                  onChange={()=>setShowPassword(!showPassword)} />
                <label htmlFor="showPass">Show Password</label>
              </div>
            </div>

            {/* SHOP ADDRESS */}
            <div className="vr-section">
              <h3>Shop Address</h3>

              {["shopStreet","shopArea","shopCity","shopPincode"].map((field,i)=>(
                <div className="vr-input-group" key={i}>
                  <input type="text" placeholder=" " required
                    value={formData[field]}
                    onChange={(e)=>setFormData({...formData,[field]:e.target.value})}/>
                  <label>{field.replace("shop","")}</label>
                </div>
              ))}
            </div>

            {/* IMAGE */}
            <div className="vr-section">
              <h3>Shop Image</h3>

              <input
                type="file"
                ref={fileInputRef}
                className="vr-file"
                accept="image/*"
                onChange={(e)=>{
                  const file = e.target.files[0]
                  if(file){
                    setPreview(URL.createObjectURL(file))
                    setFormData({...formData,shopImage:file})
                  }
                }}
              />

              {preview && <img src={preview} alt="preview" className="vr-preview" />}
            </div>

            {/* DESCRIPTION */}
            <div className="vr-section">
              <div className="vr-input-group">
                <textarea placeholder=" "
                  value={formData.description}
                  onChange={(e)=>setFormData({...formData,description:e.target.value})}/>
                <label>Description</label>
              </div>
            </div>

            {/* HOME ADDRESS */}
            <div className="vr-section">
              <h3>Home Address</h3>

              {["homeStreet","homeArea","homeCity","homePincode"].map((field,i)=>(
                <div className="vr-input-group" key={i}>
                  <input type="text" placeholder=" " required
                    value={formData[field]}
                    onChange={(e)=>setFormData({...formData,[field]:e.target.value})}/>
                  <label>{field.replace("home","")}</label>
                </div>
              ))}
            </div>

            {/* TERMS */}
            <div className="vr-terms">
              <input type="checkbox"
                checked={isChecked}
                onChange={(e)=>setIsChecked(e.target.checked)} />
              <label>
                 I agree to <Link to="/terms/vendor">Policies</Link>
              </label>
            </div>

            <button type="submit"
              disabled={!isChecked || !formData.shopImage || loading}>
              {loading ? "Submitting..." : "Register Shop"}
            </button>

            <p className="vr-login">
              Already registered? <Link to="/vendor/login">Login</Link>
            </p>

          </form>

        </div>
      </div>
    </>
  )
}

export default VendorRegistrationPage