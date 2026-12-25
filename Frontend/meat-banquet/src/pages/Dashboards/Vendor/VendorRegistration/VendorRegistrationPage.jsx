import { useState, useRef } from "react"
import "./VendorRegistrationPage.css"
import Axios from "axios"
import { Link, useNavigate } from "react-router-dom"
import Navbar from "../../../../components/NavBar/Navbar"

const SHOP_FIELDS = [
  ["shopStreet", "Street", "address-line1"],
  ["shopArea", "Area", "address-line2"],
  ["shopCity", "City", "address-level2"],
  ["shopPincode", "Pincode", "postal-code"]
]

const HOME_FIELDS = [
  ["homeStreet", "Street", "address-line1"],
  ["homeArea", "Area", "address-line2"],
  ["homeCity", "City", "address-level2"],
  ["homePincode", "Pincode", "postal-code"]
]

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

  // one floating-label text field; `input` overrides props (type, autoComplete, onChange...)
  const field = (key, label, { wide, ...input } = {}) => (
    <div className={`vr-input-group ${wide ? "vr-wide" : ""}`} key={key}>
      <input
        id={`vr-${key}`}
        type="text"
        placeholder=" "
        required
        value={formData[key]}
        onChange={(e) => setFormData(p => ({ ...p, [key]: e.target.value }))}
        {...input}
      />
      <label htmlFor={`vr-${key}`}>{label}</label>
    </div>
  )

  return (
    <>
      <Navbar />

      <div className="vr-container">
        <div className="vr-card">

          <header className="vr-hero">
            <span className="vr-brand">Meat Banquet</span>
            <h1 className="vr-title">Register your shop</h1>
            <p className="vr-sub">
              Fill in your details below. Our team reviews every application before a shop goes live.
            </p>
          </header>

          <form onSubmit={handleSubmit}>

            {/* YOUR DETAILS */}
            <section className="vr-section">
              <h3>Your details</h3>
              <div className="vr-grid">
                {field("name", "Full Name", { autoComplete: "name" })}
                {field("shopName", "Shop Name", { autoComplete: "organization" })}
                {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", wide: true })}
                {field("phoneNumber", "Phone Number", {
                  maxLength: 10,
                  inputMode: "numeric",
                  autoComplete: "tel-national",
                  onChange: (e) => {
                    if (/^\d*$/.test(e.target.value)) {
                      setFormData(p => ({ ...p, phoneNumber: e.target.value }))
                    }
                  }
                })}

                <div className="vr-input-group">
                  <input
                    id="vr-password"
                    type={showPassword ? "text" : "password"}
                    placeholder=" "
                    required
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
                  />
                  <label htmlFor="vr-password">Password</label>
                  <button
                    type="button"
                    className="vr-eye"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            </section>

            {/* SHOP IMAGE + DESCRIPTION */}
            <section className="vr-section">
              <h3>About your shop</h3>

              <input
                type="file"
                ref={fileInputRef}
                className="vr-file"
                accept="image/*"
                onChange={(e)=>{
                  const file = e.target.files[0]
                  if(file){
                    setPreview(URL.createObjectURL(file))
                    setFormData(p => ({ ...p, shopImage: file }))
                  }
                }}
              />

              <button
                type="button"
                className={`vr-upload ${preview ? "vr-upload--filled" : ""}`}
                onClick={() => fileInputRef.current?.click()}
              >
                {preview ? (
                  <img src={preview} alt="preview" className="vr-preview" />
                ) : (
                  <span className="vr-upload-empty">
                    <span className="vr-upload-icon" aria-hidden="true">📷</span>
                    <strong>Add a shop photo</strong>
                    <small>Required · customers see this on your shop page</small>
                  </span>
                )}
              </button>
              {preview && (
                <button type="button" className="vr-link-btn" onClick={() => fileInputRef.current?.click()}>
                  Change photo
                </button>
              )}

              <div className="vr-input-group vr-textarea">
                <textarea
                  id="vr-description"
                  placeholder=" "
                  value={formData.description}
                  onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                />
                <label htmlFor="vr-description">Description (optional)</label>
              </div>
            </section>

            {/* SHOP ADDRESS */}
            <section className="vr-section">
              <h3>Shop address</h3>
              <div className="vr-grid">
                {SHOP_FIELDS.map(([key, label, ac]) =>
                  field(key, label, {
                    autoComplete: ac,
                    wide: key === "shopStreet" || key === "shopArea",
                    ...(key === "shopPincode" ? { inputMode: "numeric" } : {})
                  })
                )}
              </div>
            </section>

            {/* HOME ADDRESS */}
            <section className="vr-section">
              <h3>Home address</h3>
              <div className="vr-grid">
                {HOME_FIELDS.map(([key, label]) =>
                  field(key, label, {
                    autoComplete: "off",
                    wide: key === "homeStreet" || key === "homeArea",
                    ...(key === "homePincode" ? { inputMode: "numeric" } : {})
                  })
                )}
              </div>
            </section>

            {/* TERMS + SUBMIT */}
            <section className="vr-section vr-submit-card">
              <div className="vr-terms">
                <input
                  type="checkbox"
                  id="vr-terms"
                  checked={isChecked}
                  onChange={(e)=>setIsChecked(e.target.checked)} />
                <label htmlFor="vr-terms">
                  I agree to <Link to="/terms/vendor">Policies</Link>
                </label>
              </div>

              <button
                type="submit"
                className="vr-submit"
                disabled={!isChecked || !formData.shopImage || loading}>
                {loading ? "Submitting..." : "Register Shop"}
              </button>

              {(!isChecked || !formData.shopImage) && !loading && (
                <p className="vr-hint">
                  {!formData.shopImage && "Add a shop photo"}
                  {!formData.shopImage && !isChecked && " and "}
                  {!isChecked && (formData.shopImage ? "Accept the policies" : "accept the policies")}
                  {" "}to continue.
                </p>
              )}

              <p className="vr-login">
                Already registered? <Link to="/vendor/login">Login</Link>
              </p>
            </section>

          </form>
        </div>
      </div>
    </>
  )
}

export default VendorRegistrationPage