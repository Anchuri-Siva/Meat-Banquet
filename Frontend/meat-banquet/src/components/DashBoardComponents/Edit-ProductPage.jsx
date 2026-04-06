import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import './Edit-ProductPage.css'
import Logo from '../../assets/logo.png'

function EditProductPage() {

  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [originalProduct, setOriginalProduct] = useState(null)
  const [availLoading, setAvailLoading] = useState(false)

  // ✅ CHANGE DETECTION
  const isChanged = () => {
    if (!product || !originalProduct) return false

    const basic =
      product.name !== originalProduct.name ||
      Number(product.price) !== Number(originalProduct.price) ||
      (product.description || "") !== (originalProduct.description || "") ||
      image !== null

    if (product.weightType === "variable") {
      return basic || product.unit !== originalProduct.unit
    }

    if (product.weightType === "fixed") {
      return (
        basic ||
        product.fixedWeight?.minWeight !== originalProduct.fixedWeight?.minWeight ||
        product.fixedWeight?.maxWeight !== originalProduct.fixedWeight?.maxWeight ||
        product.fixedWeight?.pieces !== originalProduct.fixedWeight?.pieces
      )
    }

    return basic
  }

  const changed = isChanged()

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await Axios.get(
          `${import.meta.env.VITE_Product_Api_Url}/product/${id}`
        )
        setProduct(res.data.product)
        setOriginalProduct(res.data.product)
      } catch (err) {
        console.log(err)
      }
    }
    fetchProduct()
  }, [id])

  const handleChange = (e) => {
    setProduct({ ...product, [e.target.name]: e.target.value })
  }

  const handleFixedChange = (field, value) => {
    setProduct(prev => ({
      ...prev,
      fixedWeight: {
        ...prev.fixedWeight,
        [field]: value
      }
    }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  // ✅ AVAILABILITY
  const handleAvailabilityToggle = async () => {
    if (availLoading) return

    const optimistic = !product.isAvailable
    setProduct(prev => ({ ...prev, isAvailable: optimistic }))
    setAvailLoading(true)

    try {
      const token = localStorage.getItem("vendorToken")
      const formData = new FormData()
      formData.append("isAvailable", optimistic)

      const res = await Axios.put(
        `${import.meta.env.VITE_Product_Api_Url}/product/${id}`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      setProduct(prev => ({
        ...prev,
        isAvailable: res.data.product.isAvailable
      }))

    } catch (err) {
      setProduct(prev => ({ ...prev, isAvailable: !optimistic }))
      alert("Failed to update availability")
    } finally {
      setAvailLoading(false)
    }
  }

  // ✅ UPDATE
  const handleUpdate = async (e) => {
    e.preventDefault()

    try {
      const formData = new FormData()

      formData.append("name", product.name)
      formData.append("price", product.price)
      formData.append("description", product.description)

      if (product.weightType === "variable") {
        formData.append("unit", product.unit)
      }

      if (product.weightType === "fixed") {
        if (product.fixedWeight?.minWeight)
          formData.append("minWeight", product.fixedWeight.minWeight)

        if (product.fixedWeight?.maxWeight)
          formData.append("maxWeight", product.fixedWeight.maxWeight)

        if (product.fixedWeight?.pieces)
          formData.append("pieces", product.fixedWeight.pieces)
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
    }
  }

  const handleDelete = async () => {
    if (!window.confirm("Delete this product?")) return

    try {
      const token = localStorage.getItem("vendorToken")

      await Axios.delete(
        `${import.meta.env.VITE_Product_Api_Url}/product/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      alert("Product deleted ❌")
      navigate("/vendor/dashboard?page=myProducts")

    } catch (err) {
      console.log(err)
    }
  }

  const handleCancel = () => {
    if (changed) {
      const confirmLeave = window.confirm("Unsaved changes. Leave?")
      if (!confirmLeave) return
    }
    navigate("/vendor/dashboard?page=myProducts")
  }

  if (!product) return <h3>Loading...</h3>

  return (
    <div className="edit-product-page">

      {/* IMAGE */}
      <div className="edit-product-image">
        <img
          src={preview || product.image || Logo}
          alt={product.name}
        />

        <div className={`avail-badge ${product.isAvailable ? "avail-in" : "avail-out"}`}>
          {product.isAvailable ? "In Stock" : "Out of Stock"}
        </div>
      </div>

      {/* FORM */}
      <div className="edit-product-form">

        <div className="form-title-row">
          <h2>Edit Product</h2>

          <div className="avail-toggle-wrapper">
            <div
              className={`avail-toggle-track ${product.isAvailable ? "avail-on" : "avail-off"} ${availLoading ? "avail-loading" : ""}`}
              onClick={handleAvailabilityToggle}
            >
              <div className="avail-toggle-thumb" />
            </div>

            <span className={`avail-toggle-label ${product.isAvailable ? "label-on" : "label-off"}`}>
              {availLoading ? "..." : product.isAvailable ? "Available" : "Out of Stock"}
            </span>
          </div>
        </div>

        <form onSubmit={handleUpdate}>

          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={product.name}
            onChange={handleChange}
          />

          <label>Price</label>
          <input
            type="number"
            name="price"
            value={product.price}
            onChange={handleChange}
          />

          {/* VARIABLE */}
          {product.weightType === "variable" && (
            <>
              <label>Unit</label>
              <input
                type="text"
                name="unit"
                value={product.unit || ""}
                onChange={handleChange}
              />
            </>
          )}

          {/* FIXED */}
          {product.weightType === "fixed" && (
            <>
              <label>Min Weight (g)</label>
              <input
                type="number"
                value={product.fixedWeight?.minWeight || ""}
                onChange={(e) => handleFixedChange("minWeight", e.target.value)}
              />

              <label>Max Weight (g)</label>
              <input
                type="number"
                value={product.fixedWeight?.maxWeight || ""}
                onChange={(e) => handleFixedChange("maxWeight", e.target.value)}
              />

              <label>Pieces</label>
              <input
                type="number"
                value={product.fixedWeight?.pieces || ""}
                onChange={(e) => handleFixedChange("pieces", e.target.value)}
              />
            </>
          )}

          <label>Description</label>
          <textarea
            name="description"
            value={product.description || ""}
            onChange={handleChange}
          />

          <label>Change Image</label>
          <input type="file" onChange={handleImageChange} />

          <button className="update-btn" disabled={!changed}>
            Update Product
          </button>

          <button type="button" className="cancel-btn" onClick={handleCancel}>
            Cancel
          </button>

          <button type="button" className="delete-btn" onClick={handleDelete}>
            Delete Product
          </button>

        </form>
      </div>

    </div>
  )
}

export default EditProductPage