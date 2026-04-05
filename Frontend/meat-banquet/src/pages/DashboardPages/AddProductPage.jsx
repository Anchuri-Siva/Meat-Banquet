import React, { useState } from "react"
import Axios from "axios"
import "./AddProductPage.css"

function AddProductPage() {

  const [weightType, setWeightType] = useState("variable")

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
      const token = localStorage.getItem("vendorToken")

      const payload = new FormData()

      // ✅ Common fields
      payload.append("name", formData.name)
      payload.append("price", Number(formData.price))
      payload.append("description", formData.description)
      payload.append("weightType", weightType)

      if (formData.preparationTime) {
        payload.append("preparationTime", Number(formData.preparationTime))
      }

      // ✅ Category optional
      if (formData.category.trim()) {
        payload.append("category", formData.category.trim())
      }

      // ✅ Variable product
      if (weightType === "variable") {
        payload.append("unit", formData.unit)
      }

      // ✅ Fixed product (IMPORTANT FIX)
     if (weightType === "fixed") {

        if (formData.minWeight) {
          payload.append("minWeight", Number(formData.minWeight))
        }

        if (formData.maxWeight) {
          payload.append("maxWeight", Number(formData.maxWeight))
        }

        if (formData.pieces) {
          payload.append("pieces", Number(formData.pieces))
        }

        // frontend validation (optional but good)
        if (!formData.minWeight && !formData.maxWeight && !formData.pieces) {
          return alert("Please fill at least one fixed product field")
        }
      }

      // ✅ Image
      if (image) {
        payload.append("image", image)
      }

      // 🔥 DEBUG (optional)
      console.log("API URL:", import.meta.env.VITE_ADD_PRODUCT_URL)

      await Axios.post(
        import.meta.env.VITE_ADD_PRODUCT_URL,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      alert("✅ Product added successfully")

      // RESET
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
      console.log(error)
      alert(error.response?.data?.message || "❌ Failed to add product")
    }
  }

  return (
    <div className="add-product-container">

      <h2>Add New Product</h2>

      <form className="product-form" onSubmit={handleSubmit}>

        {/* PRODUCT TYPE */}
        <label>Product Type</label>
        <div className="type-toggle">
          <button
            type="button"
            className={`type-btn ${weightType === "variable" ? "type-btn--active" : ""}`}
            onClick={() => setWeightType("variable")}
          >
            ⚖️ Variable Weight
            <span>Customer selects quantity (kg/litre)</span>
          </button>

          <button
            type="button"
            className={`type-btn ${weightType === "fixed" ? "type-btn--active" : ""}`}
            onClick={() => setWeightType("fixed")}
          >
            📦 Fixed Pack
            <span>Pre-packed items</span>
          </button>
        </div>

        {/* NAME */}
        <label>Product Name *</label>
        <input name="name" value={formData.name} onChange={handleChange} required />

        {/* PRICE */}
        <label>Price (₹) *</label>
        <input name="price" type="number" value={formData.price} onChange={handleChange} required />

        {/* VARIABLE */}
        {weightType === "variable" && (
          <>
            <label>Unit *</label>
            <select name="unit" value={formData.unit} onChange={handleChange} className="product-select">
              <option value="kg">kg</option>
              <option value="litre">litre</option>
              <option value="piece">piece</option>
              <option value="pack">pack</option>
            </select>
          </>
        )}

        {/* FIXED */}
        {weightType === "fixed" && (
          <div className="fixed-fields">
            <p className="fixed-fields-hint">
              Fill at least one field
            </p>

            <div className="fixed-fields-grid">
              <div>
                <label>Min Weight (g)</label>
                <input name="minWeight" type="number" value={formData.minWeight} onChange={handleChange} />
              </div>

              <div>
                <label>Max Weight (g)</label>
                <input name="maxWeight" type="number" value={formData.maxWeight} onChange={handleChange} />
              </div>

              <div>
                <label>Pieces</label>
                <input name="pieces" type="number" value={formData.pieces} onChange={handleChange} />
              </div>
            </div>
          </div>
        )}

        {/* PREP TIME */}
        <label>Preparation Time (minutes)</label>
        <input name="preparationTime" type="number" value={formData.preparationTime} onChange={handleChange} />

        {/* CATEGORY (UPDATED) */}
        <label>Category (optional)</label>
        <input
          name="category"
          placeholder="e.g. Chicken, Mutton, Fish"
          value={formData.category}
          onChange={handleChange}
        />

        {/* DESCRIPTION */}
        <label>Description</label>
        <textarea name="description" value={formData.description} onChange={handleChange} />

        {/* IMAGE */}
        <label>Upload Image</label>
        <input type="file" accept="image/*" onChange={handleImageChange} />
        {preview && <img src={preview} alt="preview" className="preview-image" />}

        <button type="submit" className="add-product-btn">
          Add Product
        </button>

      </form>
    </div>
  )
}

export default AddProductPage