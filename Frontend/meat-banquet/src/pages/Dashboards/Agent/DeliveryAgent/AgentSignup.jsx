import React, { useState } from "react"
import { useNavigate } from "react-router-dom"
import "./AgentSignup.css"
import {Link} from "react-router-dom"
function AgentSignup() {
  const navigate = useNavigate()

  const [form, setForm] = useState({})
  const [files, setFiles] = useState({})
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleFile = (e) => {
    setFiles({ ...files, [e.target.name]: e.target.files[0] })
  }

  const validateBeforeSubmit = () => {
    // Aadhar OR PAN validation
    const hasAadhar = form.aadharNumber && files.aadharFront
    const hasPan = form.panNumber && files.panImage

    if (!hasAadhar && !hasPan) {
      alert("Provide either Aadhar OR PAN details")
      return false
    }

    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateBeforeSubmit()) return

    setLoading(true)

    const formData = new FormData()

    Object.keys(form).forEach(key => {
      formData.append(key, form[key])
    })

    Object.keys(files).forEach(key => {
      formData.append(key, files[key])
    })

    try {
      const res = await fetch(
        import.meta.env.VITE_DELIVERY_AGENT_BASE_URL + "/signup",
        {
          method: "POST",
          body: formData
        }
      )

      const data = await res.json()

      if (res.ok) {
        alert("Signup successful. Wait for admin verification.")
        navigate("/delivery-agent/login")   // ✅ redirect
      } else {
        alert(data.message)
      }
    } catch (err) {
      alert("Something went wrong")
    }

    setLoading(false)
  }

  return (
    <div className="as-container">
      <div className="as-card">

        <h2 className="as-brand">Delivery Agent Signup</h2>

        <p className="as-note">
          Upload clear images (JPG/PNG) under <b>5MB</b>. Make sure documents are readable.
        </p>

        <form onSubmit={handleSubmit}>

          {/* BASIC */}
          <div className="as-section">
            <h3>Basic Details</h3>

            <input name="name" placeholder="Full Name" required onChange={handleChange}/>
            <input name="email" placeholder="Email" required onChange={handleChange}/>
            <div className="as-password-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Password"
              required
              onChange={handleChange}
            />

            <span
              className="as-eye"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "🙈" : "👁️"}
            </span>
          </div>
            <input name="phoneNumber" placeholder="Phone Number" required onChange={handleChange}/>
          </div>

          {/* PROFILE */}
          <div className="as-section">
            <h3>Profile Photo</h3>

            <label>Upload Profile Image (clear face, &lt; 5MB)</label>
            <input type="file" name="profileImage" required onChange={handleFile}/>
          </div>

          {/* LICENCE */}
          <div className="as-section">
            <h3>Driving Licence</h3>

            <input name="drivingLicenceNumber" placeholder="Licence Number" required onChange={handleChange}/>

            <label>Licence Front (clear image, &lt; 5MB)</label>
            <input type="file" name="licenceFront" required onChange={handleFile}/>

            <label>Licence Back (clear image, &lt; 5MB)</label>
            <input type="file" name="licenceBack" required onChange={handleFile}/>
          </div>

          {/* VEHICLE */}
          <div className="as-section">
            <h3>Vehicle Details</h3>

            <input name="vehicleType" placeholder="Vehicle Type (Bike)" onChange={handleChange}/>
            <input name="vehicleNumberPlate" placeholder="Number Plate" onChange={handleChange}/>

            <label>Vehicle Image (side view, &lt; 5MB)</label>
            <input type="file" name="bikeImage" required onChange={handleFile}/>
          </div>

          {/* IDENTITY */}
          <div className="as-section">
            <h3>Identity Proof (Aadhar OR PAN)</h3>

            <p className="as-sub-note">
              Provide <b>either Aadhar OR PAN</b> (not both required)
            </p>

            {/* AADHAR */}
            <input name="aadharNumber" placeholder="Aadhar Number" onChange={handleChange}/>
            
            <label>Aadhar Front (&lt; 5MB)</label>
            <input type="file" name="aadharFront" onChange={handleFile}/>

            <label>Aadhar Back (&lt; 5MB)</label>
            <input type="file" name="aadharBack" onChange={handleFile}/>

            {/* PAN */}
            <input name="panNumber" placeholder="PAN Number" onChange={handleChange}/>

            <label>PAN Image (&lt; 5MB)</label>
            <input type="file" name="panImage" onChange={handleFile}/>
          </div>
            
          <button disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
          <p className="ar-login">
            Already registered? <Link to="/delivery-agent/login">Login</Link>
            </p>
        </form>
        

      </div>
    </div>
  )
}

export default AgentSignup