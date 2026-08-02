import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import './Edit-ProductPage.css'
import Logo from '../../assets/logo.png'

function EditProductPage() {

  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const switchTypeRequested = searchParams.get("switchType") === "1"

  const [product, setProduct] = useState(null)
  const [originalProduct, setOriginalProduct] = useState(null)
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)

  const [weightType, setWeightType] = useState("variable")
  const [unit, setUnit] = useState("kg")
  const [minWeight, setMinWeight] = useState("")
  const [maxWeight, setMaxWeight] = useState("")
  const [pieces, setPieces] = useState("")
  const [showTypeSwitch, setShowTypeSwitch] = useState(false)

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await Axios.get(
          `${import.meta.env.VITE_Product_Api_Url}/product/${id}`
        )
        const p = res.data.product
        setProduct(p)
        setOriginalProduct(p)

        setWeightType(p.weightType || "variable")
        setUnit(p.unit || "kg")
        setMinWeight(p.fixedWeight?.minWeight ?? "")
        setMaxWeight(p.fixedWeight?.maxWeight ?? "")
        setPieces(p.fixedWeight?.pieces ?? "")

        if (switchTypeRequested) setShowTypeSwitch(true)
      } catch (err) {
        console.log(err)
      }
    }
    fetchProduct()
  }, [id, switchTypeRequested])

  const isChanged = () => {
    if (!product || !originalProduct) return false

    const fixedWeightChanged =
      weightType === "fixed" &&
      (String(minWeight) !== String(originalProduct.fixedWeight?.minWeight ?? "") ||
       String(maxWeight) !== String(originalProduct.fixedWeight?.maxWeight ?? "") ||
       String(pieces) !== String(originalProduct.fixedWeight?.pieces ?? ""))

    const unitChanged = weightType === "variable" && unit !== (originalProduct.unit || "kg")

    return (
      product.name !== originalProduct.name ||
      Number(product.price) !== Number(originalProduct.price) ||
      product.description !== originalProduct.description ||
      product.category !== originalProduct.category ||
      product.pricingMode !== originalProduct.pricingMode ||
      weightType !== (originalProduct.weightType || "variable") ||
      fixedWeightChanged ||
      unitChanged ||
      image !== null
    )
  }

  const changed = isChanged()

  const handleChange = (e) => {
    setProduct({ ...product, [e.target.name]: e.target.value })
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleUpdate = async (e) => {
    e.preventDefault()

    if (weightType === "variable" && !unit) {
      alert("Please select a unit for a variable-weight product")
      return
    }

    if (weightType === "fixed" && !minWeight && !maxWeight && !pieces) {
      alert("Please set at least one of min weight, max weight, or pieces for a fixed-pack product")
      return
    }

    try {
      const formData = new FormData()

      formData.append("name", product.name)
      formData.append("price", product.price)
      formData.append("description", product.description)
      formData.append("category", product.category)
      formData.append("pricingMode", product.pricingMode)
      formData.append("weightType", weightType)

      if (weightType === "variable") {
        formData.append("unit", unit)
      } else {
        if (minWeight !== "") formData.append("minWeight", minWeight)
        if (maxWeight !== "") formData.append("maxWeight", maxWeight)
        if (pieces !== "") formData.append("pieces", pieces)
      }

      if (image) formData.append("image", image)

      const token = localStorage.getItem("vendorToken")

      await Axios.put(
        `${import.meta.env.VITE_Product_Api_Url}/product/${id}`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      alert("Product updated ✅")
      navigate("/vendor/dashboard?page=myProducts")

    } catch (err) {
      console.log(err)
      alert(err.response?.data?.message || "Failed to update product")
    }
  }

  if (!product) return <p className="ep-loading">Loading…</p>

  return (
    <div className="ep-page">
      <div className="ep-container">

        <div className="ep-image-col">
          <div className="ep-image-wrap">
            <img src={preview || product.image || Logo} alt={product.name} />
          </div>
          <label className="ep-image-upload">
            📷 Change Photo
            <input type="file" accept="image/*" onChange={handleImageChange} hidden />
          </label>
        </div>

        <div className="ep-form-col">
          <h2 className="ep-title">Edit Product</h2>

          <form onSubmit={handleUpdate}>

            <div className="ep-field">
              <label>Product Name</label>
              <input type="text" name="name" value={product.name} onChange={handleChange} />
            </div>

            <div className="ep-field-row">
              <div className="ep-field">
                <label>Category</label>
                <select name="category" value={product.category} onChange={handleChange}>
                  <option value="chicken">Chicken</option>
                  <option value="mutton">Mutton</option>
                  <option value="fish">Fish</option>
                  <option value="general">General</option>
                </select>
              </div>

              <div className="ep-field">
                <label>Pricing Mode</label>
                <select name="pricingMode" value={product.pricingMode} onChange={handleChange}>
                  <option value="manual">Manual Price</option>
                  <option value="market">Market Auto Price</option>
                </select>
              </div>
            </div>

            <div className="ep-field">
              <label>Price</label>
              <input
                type="number"
                name="price"
                value={product.price}
                onChange={handleChange}
                disabled={product.pricingMode === "market"}
              />
              {product.pricingMode === "market" && (
                <p className="ep-hint">Price is controlled automatically by market</p>
              )}
            </div>

            {/* ── WEIGHT TYPE SWITCH ─────────────────────────── */}
            <div className={`ep-type-section ${showTypeSwitch ? "ep-type-section--open" : ""}`}>
              <button
                type="button"
                className="ep-type-toggle-header"
                onClick={() => setShowTypeSwitch(v => !v)}
              >
                <span>
                  Product Type: <strong>{weightType === "fixed" ? "Fixed Pack" : "Variable Weight"}</strong>
                </span>
                <span className="ep-type-toggle-arrow">{showTypeSwitch ? "▲" : "▼"}</span>
              </button>

              {showTypeSwitch && (
                <div className="ep-type-body">
                  <div className="ep-type-pills">
                    <button
                      type="button"
                      className={`ep-type-pill ${weightType === "variable" ? "ep-type-pill--active" : ""}`}
                      onClick={() => setWeightType("variable")}
                    >
                      ⚖️ Variable Weight
                    </button>
                    <button
                      type="button"
                      className={`ep-type-pill ${weightType === "fixed" ? "ep-type-pill--active" : ""}`}
                      onClick={() => setWeightType("fixed")}
                    >
                      📦 Fixed Pack
                    </button>
                  </div>

                  {weightType === "variable" ? (
                    <div className="ep-field">
                      <label>Unit</label>
                      <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="piece">piece</option>
                      </select>
                    </div>
                  ) : (
                    <div className="ep-fixed-grid">
                      <div className="ep-field">
                        <label>Min Weight (g)</label>
                        <input type="number" value={minWeight} onChange={(e) => setMinWeight(e.target.value)} placeholder="e.g. 450" />
                      </div>
                      <div className="ep-field">
                        <label>Max Weight (g)</label>
                        <input type="number" value={maxWeight} onChange={(e) => setMaxWeight(e.target.value)} placeholder="e.g. 500" />
                      </div>
                      <div className="ep-field">
                        <label>Pieces</label>
                        <input type="number" value={pieces} onChange={(e) => setPieces(e.target.value)} placeholder="e.g. 6" />
                      </div>
                    </div>
                  )}

                  <p className="ep-hint">
                    Switching type changes how this product is sold — fill in at least one relevant field before saving.
                  </p>
                </div>
              )}
            </div>

            <div className="ep-field">
              <label>Description</label>
              <textarea name="description" value={product.description || ""} onChange={handleChange} rows={4} />
            </div>

            <div className="ep-actions">
              <button type="submit" className="ep-update-btn" disabled={!changed}>
                Update Product
              </button>
              <button
                type="button"
                className="ep-cancel-btn"
                onClick={() => navigate("/vendor/dashboard?page=myProducts")}
              >
                Cancel
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  )
}

export default EditProductPage