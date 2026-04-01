import { useState, useRef } from "react"
import "./AddVendor.css"
import Axios from "axios"

function AddVendor() {

  const fileInputRef = useRef(null)

  const [preview, setPreview] = useState(null)

  const [formData, setFormData] = useState({
    name: "",
    shopName: "",
    email: "",
    phoneNumber: "",
    password: "",
    description: "",
    shopImage: null,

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

    try {

      const data = new FormData()

      Object.keys(formData).forEach(key => {
        data.append(key, formData[key])
      })

      const token = localStorage.getItem("adminToken")

      const res = await Axios.post(
        import.meta.env.VITE_ADMIN_ADD_VENDOR_URL,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        }
      )

      alert("✅ Vendor added and approved!")

      setFormData({
        name: "",
        shopName: "",
        email: "",
        phoneNumber: "",
        password: "",
        description: "",
        shopImage: null,

        shopStreet: "",
        shopArea: "",
        shopCity: "",
        shopPincode: "",

        homeStreet: "",
        homeArea: "",
        homeCity: "",
        homePincode: ""
      })

      setPreview(null)
      fileInputRef.current.value = ""

    } catch (err) {
      alert(err.response?.data?.message || "Failed")
    }
  }

  return (
    <div className="add-vendor-page">

      <form className="add-vendor-form" onSubmit={handleSubmit}>

        <h2>Add Vendor (Admin)</h2>

        <input placeholder="Full Name" required
          value={formData.name}
          onChange={e => setFormData({ ...formData, name: e.target.value })}
        />

        <input placeholder="Shop Name" required
          value={formData.shopName}
          onChange={e => setFormData({ ...formData, shopName: e.target.value })}
        />

        <input type="email" placeholder="Email" required
          value={formData.email}
          onChange={e => setFormData({ ...formData, email: e.target.value })}
        />

        <input placeholder="Phone Number" maxLength={10} required
          value={formData.phoneNumber}
          onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
        />

        <input type="password" placeholder="Password" required
          value={formData.password}
          onChange={e => setFormData({ ...formData, password: e.target.value })}
        />

        <h4>Shop Address</h4>

        <input placeholder="Street"
          value={formData.shopStreet}
          onChange={e => setFormData({ ...formData, shopStreet: e.target.value })}
        />

        <input placeholder="Area"
          value={formData.shopArea}
          onChange={e => setFormData({ ...formData, shopArea: e.target.value })}
        />

        <input placeholder="City"
          value={formData.shopCity}
          onChange={e => setFormData({ ...formData, shopCity: e.target.value })}
        />

        <input placeholder="Pincode"
          value={formData.shopPincode}
          onChange={e => setFormData({ ...formData, shopPincode: e.target.value })}
        />

        <h4>Home Address</h4>

        <input placeholder="Street"
          value={formData.homeStreet}
          onChange={e => setFormData({ ...formData, homeStreet: e.target.value })}
        />

        <input placeholder="Area"
          value={formData.homeArea}
          onChange={e => setFormData({ ...formData, homeArea: e.target.value })}
        />

        <input placeholder="City"
          value={formData.homeCity}
          onChange={e => setFormData({ ...formData, homeCity: e.target.value })}
        />

        <input placeholder="Pincode"
          value={formData.homePincode}
          onChange={e => setFormData({ ...formData, homePincode: e.target.value })}
        />

        <textarea placeholder="Description"
          value={formData.description}
          onChange={e => setFormData({ ...formData, description: e.target.value })}
        />

        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.target.files[0]
            setFormData({ ...formData, shopImage: file })
            setPreview(URL.createObjectURL(file))
          }}
        />

        {preview && <img src={preview} className="preview" />}

        <button type="submit">Add Vendor</button>

      </form>
    </div>
  )
}

export default AddVendor