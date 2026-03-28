import React, { useState } from "react";
import Axios from "axios";
import "./AddProductPage.css";

function AddProductPage() {

  const [formData, setFormData] = useState({
    name: "",
    price: "",
    preparationTime: "",
    unit: "",
    description: ""
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);


  // HANDLE INPUT CHANGE
  const handleChange = (e) => {

    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value
    });

  };


  // HANDLE IMAGE CHANGE
  const handleImageChange = (e) => {

    const file = e.target.files[0];

    if (!file) return;

    setImage(file);
    setPreview(URL.createObjectURL(file));

  };


  // SUBMIT FORM
  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      const token = localStorage.getItem("vendorToken");

      const payload = new FormData();

      payload.append("name", formData.name);
      payload.append("price", formData.price);
      payload.append("preparationTime", formData.preparationTime);
      payload.append("unit", formData.unit);
      payload.append("description", formData.description);

      if (image) {
        payload.append("image", image);
      }


      await Axios.post(
        import.meta.env.VITE_ADD_PRODUCT_URL,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data"
          }
        }
      );


      alert("Product added successfully");


      // RESET FORM
      setFormData({
        name: "",
        price: "",
        preparationTime: "",
        unit: "",
        description: ""
      });

      setImage(null);
      setPreview(null);

    } catch (error) {

      console.log(error);
      alert("Failed to add product");

    }

  };


  return (

    <div className="add-product-container">

      <h2>Add New Product</h2>

      <form className="product-form" onSubmit={handleSubmit}>

        {/* NAME */}
        <label>Product Name</label>
        <input
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
        />


        {/* PRICE */}
        <label>Price</label>
        <input
          name="price"
          type="number"
          value={formData.price}
          onChange={handleChange}
          required
        />


        {/* PREPARATION TIME */}
        <label>Preparation Time (minutes)</label>
        <input
          name="preparationTime"
          type="number"
          value={formData.preparationTime}
          onChange={handleChange}
        />


        {/* UNIT */}
        <label>Unit (plate / piece / kg etc)</label>
        <input
          name="unit"
          value={formData.unit}
          onChange={handleChange}
        />


        {/* DESCRIPTION */}
        <label>Description</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
        />


        {/* IMAGE */}
        <label>Upload Image</label>

        <input
          type="file"
          accept="image/*"
          onChange={handleImageChange}
        />


        {preview && (
          <img
            src={preview}
            alt="preview"
            className="preview-image"
          />
        )}


        {/* SUBMIT BUTTON */}
        <button
          type="submit"
          className="add-product-btn"
        >
          Add Product
        </button>


      </form>

    </div>

  );

}

export default AddProductPage;