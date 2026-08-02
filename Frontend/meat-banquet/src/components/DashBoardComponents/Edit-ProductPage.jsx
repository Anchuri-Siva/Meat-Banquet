import React, { useEffect, useState } from 'react'
import Axios from 'axios'
import { useParams, useNavigate } from 'react-router-dom'
import './Edit-ProductPage.css'
import Logo from '../../assets/logo.png'

function EditProductPage() {

  const { id } = useParams()
  const navigate = useNavigate()

  const [product, setProduct] = useState(null)
  const [originalProduct, setOriginalProduct] = useState(null)
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)

  // ✅ CHANGE DETECTION (UPDATED)
  const isChanged = () => {
    if (!product || !originalProduct) return false

    return (
      product.name !== originalProduct.name ||
      Number(product.price) !== Number(originalProduct.price) ||
      product.description !== originalProduct.description ||
      product.category !== originalProduct.category ||
      product.pricingMode !== originalProduct.pricingMode ||
      image !== null
    )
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

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  // ✅ UPDATE
  const handleUpdate = async (e) => {
    e.preventDefault()

    try {
      const formData = new FormData()

      formData.append("name", product.name)
      formData.append("price", product.price)
      formData.append("description", product.description)
      formData.append("category", product.category)
      formData.append("pricingMode", product.pricingMode)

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

  if (!product) return <h3>Loading...</h3>

  return (
    <div className="edit-product-page">

      {/* IMAGE */}
      <div className="edit-product-image">
        <img
          src={preview || product.image || Logo}
          alt={product.name}
        />
      </div>

      {/* FORM */}
      <div className="edit-product-form">

        <h2>Edit Product</h2>

        <form onSubmit={handleUpdate}>

          <label>Product Name</label>
          <input
            type="text"
            name="name"
            value={product.name}
            onChange={handleChange}
          />

          {/* CATEGORY */}
          <label>Category</label>
          <select
            name="category"
            value={product.category}
            onChange={handleChange}
          >
            <option value="chicken">Chicken</option>
            <option value="mutton">Mutton</option>
            <option value="fish">Fish</option>
            <option value="general">General</option>
          </select>

          {/* PRICING MODE */}
          <label>Pricing Mode</label>
          <select
            name="pricingMode"
            value={product.pricingMode}
            onChange={handleChange}
          >
            <option value="manual">Manual Price</option>
            <option value="market">Market Auto Price</option>
          </select>

          {/* PRICE */}
          <label>Price</label>
          <input
            type="number"
            name="price"
            value={product.price}
            onChange={handleChange}
            disabled={product.pricingMode === "market"}
          />

          {product.pricingMode === "market" && (
            <p className="hint-text">
              Price is controlled automatically by market
            </p>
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

          <button
            type="button"
            className="cancel-btn"
            onClick={() => navigate("/vendor/dashboard?page=myProducts")}
          >
            Cancel
          </button>

        </form>
      </div>

    </div>
  )
}

export default EditProductPage