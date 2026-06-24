import React, { useState } from "react"
import Axios from "axios"
import "./AddProductPage.css"

function AddProductPage() {

  const [weightType, setWeightType] = useState("variable")
  const [loading, setLoading] = useState(false)
  const [pricingMode, setPricingMode] = useState("market") 
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    preparationTime: "",
    description: "",
    category: "",
    unit: "kg",
    minWeight: "",
    maxWeight: "",
    pieces: ""
  })

  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setLoading(true)

      const token = localStorage.getItem("vendorToken")
      const payload = new FormData()
      

      payload.append("name", formData.name)
      payload.append("price", Number(formData.price))
      payload.append("description", formData.description)
      payload.append("weightType", weightType)
      payload.append("pricingMode", pricingMode)

      if (formData.preparationTime) {
        payload.append("preparationTime", Number(formData.preparationTime))
      }

      if (formData.category.trim()) {
        payload.append("category", formData.category.trim())
      }

      if (weightType === "variable") {
        payload.append("unit", formData.unit)
      }

      if (weightType === "fixed") {
        if (formData.minWeight) payload.append("minWeight", Number(formData.minWeight))
        if (formData.maxWeight) payload.append("maxWeight", Number(formData.maxWeight))
        if (formData.pieces) payload.append("pieces", Number(formData.pieces))

        if (!formData.minWeight && !formData.maxWeight && !formData.pieces) {
          alert("Please fill at least one fixed product field")
          setLoading(false)
          return
        }
      }

      if (image) payload.append("image", image)

      await Axios.post(import.meta.env.VITE_ADD_PRODUCT_URL, payload, {
        headers: { Authorization: `Bearer ${token}` }
      })

      alert("✅ Product added successfully")

      setFormData({
        name: "",
        price: "",
        preparationTime: "",
        description: "",
        category: "",
        unit: "kg",
        minWeight: "",
        maxWeight: "",
        pieces: ""
      })

      setImage(null)
      setPreview(null)
      setWeightType("variable")

    } catch (error) {
      alert(error.response?.data?.message || "❌ Failed to add product")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ap-page">
      <div className="ap-container">

        <h2 className="ap-title">Add New Product</h2>

        <form className="ap-form" onSubmit={handleSubmit}>

          <label>Product Type</label>
          <div className="ap-type-toggle">

            <button type="button"
              className={`ap-type-btn ${weightType === "variable" ? "active" : ""}`}
              onClick={() => setWeightType("variable")}
            >
              ⚖️ Variable
              <span>Customer selects quantity</span>
            </button>

            <button type="button"
              className={`ap-type-btn ${weightType === "fixed" ? "active" : ""}`}
              onClick={() => setWeightType("fixed")}
            >
              📦 Fixed Pack
              <span>Pre-packed items</span>
            </button>

          </div>

          <label>Product Name *</label>
          <input name="name" value={formData.name} onChange={handleChange} required />

          <label>Pricing Mode</label>
            <div className="ap-type-toggle">
              <button type="button"
                className={`ap-type-btn ${pricingMode === "market" ? "active" : ""}`}
                onClick={() => setPricingMode("market")}
              >
                📈 Market Price
                <span>Auto-updates with market rate</span>
              </button>
              <button type="button"
                className={`ap-type-btn ${pricingMode === "manual" ? "active" : ""}`}
                onClick={() => setPricingMode("manual")}
              >
                ✍️ Manual Price
                <span>You control the price</span>
              </button>
            </div>
          <label>Price (₹) *</label>
          <input
              name="price"
              type="number"
              value={formData.price}
              onChange={handleChange}
              placeholder={pricingMode === "market" ? "Set your base price" : ""}
              required
            />

          {weightType === "variable" && (
            <>
              <label>Unit *</label>
              <select name="unit" value={formData.unit} onChange={handleChange}>
                <option value="kg">kg</option>
                <option value="litre">litre</option>
                <option value="piece">piece</option>
                <option value="pack">pack</option>
              </select>
            </>
          )}

          {weightType === "fixed" && (
            <div className="ap-fixed-box">

              <p className="ap-hint">Fill at least one field</p>

              <div className="ap-grid">
                <input name="minWeight" placeholder="Min Weight (g)" type="number" value={formData.minWeight} onChange={handleChange} />
                <input name="maxWeight" placeholder="Max Weight (g)" type="number" value={formData.maxWeight} onChange={handleChange} />
                <input name="pieces" placeholder="Pieces" type="number" value={formData.pieces} onChange={handleChange} />
              </div>

            </div>
          )}

          <label>Preparation Time (min)</label>
          <input name="preparationTime" type="number" value={formData.preparationTime} onChange={handleChange} />

          <label>Category</label>
          <select name="category" value={formData.category} onChange={handleChange}>
            <option value="general">General</option>
            <option value="chicken">Chicken</option>
            <option value="mutton">Mutton</option>
            <option value="fish">Fish</option>
          </select>

          <label>Description</label>
          <textarea name="description" value={formData.description} onChange={handleChange} />

          <label>Upload Image</label>
          <input type="file" accept="image/*" onChange={handleImageChange} />
          {preview && <img src={preview} alt="preview" className="ap-preview" />}

          <button type="submit" className="ap-btn" disabled={loading}>
            {loading ? "Adding..." : "Add Product"}
          </button>

        </form>
      </div>
    </div>
  )
}

export default AddProductPage