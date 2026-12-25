import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./VendorManagement.css";

function fixedWeightLabel(fw) {
  if (!fw) return "—"
  const parts = []
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g–${fw.maxWeight}g`)
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`)
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`)
  if (fw.pieces) parts.push(`${fw.pieces} pcs`)
  return parts.join(" · ") || "—"
}

function VendorManagement() {

  const [activeTab, setActiveTab]             = useState("pending");
  const [vendors, setVendors]                 = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [selectedVendor, setSelectedVendor]   = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showAddProduct, setShowAddProduct]   = useState(null);
  const [vendorForm, setVendorForm]           = useState({});
  const [productForm, setProductForm]         = useState({});
  const [newProductForm, setNewProductForm]   = useState({
    name: "", price: "", description: "", category: "general",
    preparationTime: "", weightType: "variable",pricingMode: "market",
    unit: "kg", minWeight: "", maxWeight: "", pieces: ""
  });
  const [productImage, setProductImage]       = useState(null);
  const [newProductImage, setNewProductImage] = useState(null);
  const [saving, setSaving]                   = useState(false);
  const [deleting, setDeleting]               = useState(null);
  const [vendorImage, setVendorImage]         = useState(null);
  const [pendingCount, setPendingCount] = useState(0);

  const token = localStorage.getItem("adminToken");

   // re-check whenever the vendor list changes (e.g. after an approve/reject)
  // ─── FETCH VENDORS ───────────────────────────────────────────
  const fetchVendors = async () => {
    try {
      setLoading(true);
      const res = await Axios.get(
        `${import.meta.env.VITE_GET_PENDING_VENDORS_URL}?status=${activeTab}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVendors(res.data.data || []);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVendors(); }, [activeTab]);

  useEffect(() => {
    const fetchPendingCount = async () => {
      try {
        const res = await Axios.get(
          `${import.meta.env.VITE_GET_PENDING_VENDORS_URL}?status=pending`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setPendingCount((res.data.data || []).length);
      } catch (err) {
        console.log(err.message);
      }
    };
    fetchPendingCount();
  }, [vendors]);

  // ─── VENDOR STATUS UPDATE ────────────────────────────────────
  const updateVendorStatus = async (id, status) => {
    try {
      await Axios.put(
        `${import.meta.env.VITE_UPDATE_VENDOR_URL}/${id}`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchVendors();
    } catch (err) {
      console.log(err.message);
    }
  };

  // ─── OPEN VENDOR EDIT ────────────────────────────────────────
  const openVendorEdit = (vendor) => {
    setSelectedVendor(vendor);
    setVendorForm({ ...vendor });
    setVendorImage(null);
  };

  // ─── SAVE VENDOR EDIT ────────────────────────────────────────
  const saveVendorEdit = async () => {
    try {
      setSaving(true);
      const fd = new FormData();
      const flatFields = ["name","shopName","email","phoneNumber","description","gstin","fssai","status","isActive","returnPolicy","isVerified"];
      flatFields.forEach(key => {
        if (vendorForm[key] !== undefined && vendorForm[key] !== null) fd.append(key, vendorForm[key]);
      });
      if (vendorForm.shopAddress) fd.append("shopAddress", JSON.stringify(vendorForm.shopAddress));
      if (vendorForm.homeAddress) fd.append("homeAddress", JSON.stringify(vendorForm.homeAddress));
      if (vendorForm.timings)     fd.append("timings",     JSON.stringify(vendorForm.timings));
      if (vendorImage) fd.append("shopImage", vendorImage);
      await Axios.put(`${import.meta.env.VITE_UPDATE_VENDOR_URL}/${selectedVendor._id}`, fd, { headers: { Authorization: `Bearer ${token}` } });
      setSelectedVendor(null);
      setVendorImage(null);
      fetchVendors();
    } catch (err) {
      console.log(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ─── OPEN PRODUCT EDIT ───────────────────────────────────────
  const openProductEdit = (product) => {
    setSelectedProduct(product);
    setProductForm({
      ...product,
      // flatten fixedWeight fields for easier editing
      pricingMode: product.pricingMode || "manual",
      minWeight: product.fixedWeight?.minWeight || "",
      maxWeight: product.fixedWeight?.maxWeight || "",
      pieces:    product.fixedWeight?.pieces    || ""
    });
    setProductImage(null);
  };

  // ─── SAVE PRODUCT EDIT ───────────────────────────────────────
  const saveProductEdit = async () => {
  try {
    setSaving(true)
    const fd = new FormData()

    // ✅ Only send price in manual mode — market mode price is server-calculated
    if (productForm.pricingMode === "manual") {
      if (productForm.price !== undefined && productForm.price !== "" && !Number.isNaN(Number(productForm.price))) {
        fd.append("price", productForm.price)
      }
    }

    const otherFields = [
      "name",
      "description",
      "category",
      "preparationTime",
      "isAvailable",
      "weightType",
      "pricingMode"
    ]

    otherFields.forEach(k => {
      if (
        productForm[k] !== undefined &&
        productForm[k] !== null &&
        typeof productForm[k] !== "object"
      ) {
        fd.append(k, productForm[k])
      }
    })

    if (productForm.weightType === "variable") {
      if (productForm.unit) fd.append("unit", productForm.unit)
    } else {
      if (productForm.minWeight !== "") fd.append("minWeight", productForm.minWeight)
      if (productForm.maxWeight !== "") fd.append("maxWeight", productForm.maxWeight)
      if (productForm.pieces !== "") fd.append("pieces", productForm.pieces)
    }

    if (productImage) fd.append("image", productImage)

    await Axios.put(
      `${import.meta.env.VITE_UPDATE_PRODUCT_URL}/${selectedProduct._id}`,
      fd,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    setSelectedProduct(null)
    setProductImage(null)
    fetchVendors()

  } catch (err) {
    console.log(err.message)
  } finally {
    setSaving(false)
  }
}

  // ─── ADD NEW PRODUCT ─────────────────────────────────────────
  const addProduct = async (vendorId) => {
    try {
      setSaving(true);
      const fd = new FormData();

      const commonFields = ["name","description","category","preparationTime","weightType","pricingMode"];
        commonFields.forEach(k => {
          if (newProductForm[k] !== "") fd.append(k, newProductForm[k]);
        });

        // price needs special handling since it's disabled/empty in market mode
        if (newProductForm.pricingMode === "market") {
          fd.append("price", newProductForm.price === "" ? "0" : newProductForm.price);
        } else {
          if (newProductForm.price !== "") fd.append("price", newProductForm.price);
        }

      if (newProductForm.weightType === "variable") {
        if (newProductForm.unit) fd.append("unit", newProductForm.unit);
      } else {
        if (newProductForm.minWeight !== "") fd.append("minWeight", newProductForm.minWeight);
        if (newProductForm.maxWeight !== "") fd.append("maxWeight", newProductForm.maxWeight);
        if (newProductForm.pieces    !== "") fd.append("pieces",    newProductForm.pieces);
      }

      if (newProductImage) fd.append("image", newProductImage);

      await Axios.post(
        `${import.meta.env.VITE_ADMIN_ADD_PRODUCT_URL}/${vendorId}/product`,
        fd,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setShowAddProduct(null);
      setNewProductForm({
        name: "", price: "", description: "", category: "general",
        preparationTime: "", weightType: "variable",pricingMode: "market",
        unit: "kg", minWeight: "", maxWeight: "", pieces: ""
      });
      setNewProductImage(null);
      fetchVendors();
    } catch (err) {
      console.log(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ─── DELETE PRODUCT ──────────────────────────────────────────
  const deleteProduct = async (vendorId, productId) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      setDeleting(productId);
      await Axios.delete(
        `${import.meta.env.VITE_ADMIN_DELETE_PRODUCT_URL}/${vendorId}/product/${productId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchVendors();
    } catch (err) {
      console.log(err.message);
    } finally {
      setDeleting(null);
    }
  };

  // ─── FORM HELPERS ────────────────────────────────────────────
  const setVF  = (k, v) => setVendorForm(p => ({ ...p, [k]: v }));
  const setVFA = (k, v) => setVendorForm(p => ({ ...p, shopAddress: { ...p.shopAddress, [k]: v } }));
  const setVFH = (k, v) => setVendorForm(p => ({ ...p, homeAddress: { ...p.homeAddress, [k]: v } }));
  const setVFT = (k, v) => setVendorForm(p => ({ ...p, timings:     { ...p.timings,     [k]: v } }));
  const setPF  = (k, v) => setProductForm(p => ({ ...p, [k]: v }));
  const setNPF = (k, v) => setNewProductForm(p => ({ ...p, [k]: v }));

  // ─── RENDER ──────────────────────────────────────────────────
  return (
    <div className="vm-container">

      <h2 className="vm-title">🏪 Vendor Management</h2>

      {/* TABS */}
      <div className="vm-tabs">
        {["pending","approved","rejected"].map(tab => (
          <button
            key={tab}
            className={`vm-tab ${activeTab === tab ? "vm-tab-active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === "pending" && pendingCount > 0 && (
              <span className="vm-tab-badge">{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      {loading && <p className="vm-loading">Loading vendors...</p>}
      {!loading && vendors.length === 0 && <p className="vm-empty">No {activeTab} vendors found</p>}

      <div className="vm-list">
        {vendors.map((v) => (
          <div key={v._id} className="vm-row">

            {/* ── TOP SECTION ── */}
            <div className="vm-row-top">
              <div className="vm-row-img-wrap">
                {v.shopImage
                  ? <img src={v.shopImage} alt={v.shopName} className="vm-row-img" />
                  : <div className="vm-row-img-placeholder">🏪</div>
                }
              </div>
              <div className="vm-row-main">
                <div className="vm-row-name-line">
                  <div>
                    <h3 className="vm-shop-name">{v.shopName}</h3>
                    <p className="vm-owner-name">by {v.name}</p>
                  </div>
                  <span className={`vm-status vm-status-${v.status}`}>{v.status}</span>
                </div>
                <div className="vm-info-grid">
                  <div className="vm-info-item"><span className="vm-info-label">Email</span><span className="vm-info-value">{v.email}</span></div>
                  <div className="vm-info-item"><span className="vm-info-label">Phone</span><span className="vm-info-value">{v.phoneNumber}</span></div>
                  <div className="vm-info-item"><span className="vm-info-label">City</span><span className="vm-info-value">{v.shopAddress?.city || "—"}</span></div>
                  <div className="vm-info-item"><span className="vm-info-label">Area</span><span className="vm-info-value">{v.shopAddress?.area || "—"}</span></div>
                  <div className="vm-info-item"><span className="vm-info-label">Rating</span><span className="vm-info-value">⭐ {v.rating} ({v.totalRatings})</span></div>
                  {v.timings?.openTime && (
                    <div className="vm-info-item"><span className="vm-info-label">Timings</span><span className="vm-info-value">{v.timings.openTime} – {v.timings.closeTime}</span></div>
                  )}
                  {v.description && (
                    <div className="vm-info-item vm-info-span"><span className="vm-info-label">Description</span><span className="vm-info-value">{v.description}</span></div>
                  )}
                </div>
                <div className="vm-flags">
                  <span className={`vm-pill ${v.isActive ? "vm-pill-green" : "vm-pill-red"}`}>{v.isActive ? "Active" : "Inactive"}</span>
                  <span className={`vm-pill ${v.isVerified ? "vm-pill-green" : "vm-pill-red"}`}>{v.isVerified ? "Verified" : "Unverified"}</span>
                  <span className={`vm-pill ${v.returnPolicy ? "vm-pill-green" : "vm-pill-red"}`}>{v.returnPolicy ? "Returns: Yes" : "Returns: No"}</span>
                  {v.gstin && <span className="vm-pill vm-pill-blue">GSTIN: {v.gstin}</span>}
                  {v.fssai && <span className="vm-pill vm-pill-blue">FSSAI: {v.fssai}</span>}
                </div>
                <div className="vm-actions">
                  <button className="vm-btn vm-btn-secondary" onClick={() => openVendorEdit(v)}>✏️ Edit Vendor</button>
                  {v.status === "pending" && <>
                    <button className="vm-btn vm-btn-success" onClick={() => updateVendorStatus(v._id, "approved")}>✅ Approve</button>
                    <button className="vm-btn vm-btn-danger" onClick={() => updateVendorStatus(v._id, "rejected")}>❌ Reject</button>
                  </>}
                  {v.status === "approved" && <button className="vm-btn vm-btn-danger" onClick={() => updateVendorStatus(v._id, "rejected")}>🚫 Revoke</button>}
                  {v.status === "rejected" && <button className="vm-btn vm-btn-success" onClick={() => updateVendorStatus(v._id, "approved")}>✅ Re-approve</button>}
                </div>
              </div>
            </div>

            {/* ── PRODUCTS SECTION ── */}
            <div className="vm-products-section">
              <div className="vm-products-header">
                <p className="vm-products-title">📦 Products ({v.itemMenu?.length || 0})</p>
                <button className="vm-btn vm-btn-primary vm-btn-sm" onClick={() => setShowAddProduct(v._id)}>+ Add Product</button>
              </div>

              {v.itemMenu?.length > 0 ? (
                <div className="vm-product-table">
                  <div className="vm-product-table-head">
                    <span>Image</span><span>Name</span><span>Price</span>
                    <span>Type / Unit</span><span>Category</span><span>Pricing</span> <span>Status</span><span>Actions</span>
                  </div>
                  {v.itemMenu.map((p) => (
                    <div key={p._id} className="vm-product-table-row">
                      <div className="vm-prod-img-wrap">
                        {p.image ? <img src={p.image} alt={p.name} className="vm-prod-img" /> : <div className="vm-prod-img-placeholder">📦</div>}
                      </div>
                      <span className="vm-prod-name">{p.name}</span>
                      <span>₹{p.price}</span>
                      <span>
                        {p.weightType === 'fixed'
                          ? <span className="vm-pill vm-pill-blue">Fixed · {fixedWeightLabel(p.fixedWeight)}</span>
                          : <span>{p.unit}</span>
                        }
                      </span>
                      <span>{p.category || "general"}</span>
                      <span className="vm-pill vm-pill-blue">
                        {p.pricingMode === "market" ? "📈 Market" : "✍️ Manual"}
                      </span>
                      <span className={`vm-pill ${p.isAvailable ? "vm-pill-green" : "vm-pill-red"}`}>
                        {p.isAvailable ? "In Stock" : "Out of Stock"}
                      </span>
                      <div className="vm-prod-actions">
                        <button className="vm-btn vm-btn-xs vm-btn-secondary" onClick={() => openProductEdit(p)}>✏️ Edit</button>
                        <button className="vm-btn vm-btn-xs vm-btn-danger" onClick={() => deleteProduct(v._id, p._id)} disabled={deleting === p._id}>
                          {deleting === p._id ? "..." : "🗑️ Delete"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="vm-no-products">No products added yet</p>
              )}

              {/* ── ADD PRODUCT INLINE FORM ── */}
              {showAddProduct === v._id && (
                <div className="vm-add-product-form">
                  <p className="vm-section-label">➕ New Product</p>

                  {/* WEIGHT TYPE TOGGLE */}
                  <div className="vm-field vm-field-full">
                    <label>Product Type</label>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                      {["variable","fixed"].map(t => (
                        <button
                          key={t}
                          type="button"
                          className={`vm-btn ${newProductForm.weightType === t ? "vm-btn-primary" : "vm-btn-ghost"}`}
                          onClick={() => setNPF("weightType", t)}
                        >
                          {t === "variable" ? "⚖️ Variable Weight" : "📦 Fixed Pack"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="vm-section-label">Pricing Mode</p>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                      {["market", "manual"].map(mode => (
                        <button
                          key={mode}
                          type="button"
                          className={`vm-btn ${newProductForm.pricingMode === mode ? "vm-btn-primary" : "vm-btn-ghost"}`}
                          onClick={() => setNPF("pricingMode", mode)}
                        >
                          {mode === "market" ? "📈 Market Price" : "✍️ Manual Price"}
                        </button>
                      ))}
                    </div>

                  <div className="vm-form-grid">
                    <div className="vm-field vm-field-full">
                      <label>Product Name *</label>
                      <input value={newProductForm.name} onChange={e => setNPF("name", e.target.value)} placeholder="e.g. Chicken Breast" />
                    </div>
                    <div className="vm-field">
                      <label>Price (₹) *</label>
                      <input
                        type="number"
                        value={newProductForm.price}
                        onChange={e => setNPF("price", e.target.value)}
                        disabled={newProductForm.pricingMode === "market"} // ✅ ADD
                      />
                    </div>

                    {/* Variable-only: unit */}
                    {newProductForm.weightType === "variable" && (
                      <div className="vm-field">
                        <label>Unit *</label>
                        <select className="vm-select" value={newProductForm.unit} onChange={e => setNPF("unit", e.target.value)}>
                          <option value="kg">kg</option>
                          <option value="litre">litre</option>
                          <option value="piece">piece</option>
                          <option value="pack">pack</option>
                        </select>
                      </div>
                    )}

                    {/* Fixed-only: weight fields */}
                    {newProductForm.weightType === "fixed" && (
                      <>
                        <div className="vm-field">
                          <label>Min Weight (g)</label>
                          <input type="number" placeholder="e.g. 850" value={newProductForm.minWeight} onChange={e => setNPF("minWeight", e.target.value)} />
                        </div>
                        <div className="vm-field">
                          <label>Max Weight (g)</label>
                          <input type="number" placeholder="e.g. 900" value={newProductForm.maxWeight} onChange={e => setNPF("maxWeight", e.target.value)} />
                        </div>
                        <div className="vm-field">
                          <label>Pieces</label>
                          <input type="number" placeholder="e.g. 6" value={newProductForm.pieces} onChange={e => setNPF("pieces", e.target.value)} />
                        </div>
                      </>
                    )}

                    <div className="vm-field"><label>Category</label><select className="vm-select" 
                            value={newProductForm.category} 
                            onChange={e => setNPF("category", e.target.value)}>
                            <option value="general">General</option>
                            <option value="chicken">Chicken</option>
                            <option value="mutton">Mutton</option>
                            <option value="fish">Fish</option>
                          </select></div>
                    <div className="vm-field"><label>Prep Time (mins)</label><input type="number" value={newProductForm.preparationTime} onChange={e => setNPF("preparationTime", e.target.value)} /></div>
                    <div className="vm-field vm-field-full">
                      <label>Description</label>
                      <textarea value={newProductForm.description} onChange={e => setNPF("description", e.target.value)} rows={2} />
                    </div>
                    <div className="vm-field vm-field-full">
                      <label>Product Image</label>
                      <input type="file" accept="image/*" onChange={e => setNewProductImage(e.target.files[0])} className="vm-file-input" />
                      {newProductImage && <img src={URL.createObjectURL(newProductImage)} alt="preview" className="vm-img-preview" />}
                    </div>
                  </div>

                  <div className="vm-add-product-footer">
                    <button className="vm-btn vm-btn-ghost" onClick={() => { setShowAddProduct(null); setNewProductImage(null); }}>Cancel</button>
                    <button
                      className="vm-btn vm-btn-primary"
                      onClick={() => addProduct(v._id)}
                      disabled={
                        saving ||
                        !newProductForm.name ||
                        (newProductForm.pricingMode === "manual" && !newProductForm.price)
                      }
                    >
                      {saving ? "Adding..." : "Add Product"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── VENDOR EDIT MODAL ── */}
      {selectedVendor && (
        <div className="vm-modal-overlay" onClick={() => setSelectedVendor(null)}>
          <div className="vm-modal" onClick={e => e.stopPropagation()}>
            <div className="vm-modal-header">
              <h3>✏️ Edit Vendor — {selectedVendor.shopName}</h3>
              <button className="vm-modal-close" onClick={() => setSelectedVendor(null)}>✕</button>
            </div>
            <div className="vm-modal-body">
              <p className="vm-section-label">Shop Image</p>
              <div className="vm-shop-img-edit">
                <div className="vm-shop-img-preview-wrap">
                  {vendorImage ? <img src={URL.createObjectURL(vendorImage)} alt="new preview" className="vm-shop-img-preview" />
                    : vendorForm.shopImage ? <img src={vendorForm.shopImage} alt="current shop" className="vm-shop-img-preview" />
                    : <div className="vm-shop-img-empty">🏪</div>}
                  {vendorImage && <span className="vm-img-new-badge">New</span>}
                </div>
                <div className="vm-shop-img-upload">
                  <label className="vm-file-label" htmlFor="vendor-img-input">{vendorImage ? "Change Image" : "Upload New Image"}</label>
                  <input id="vendor-img-input" type="file" accept="image/*" className="vm-file-input-hidden" onChange={e => setVendorImage(e.target.files[0])} />
                  {vendorImage && <button className="vm-btn vm-btn-ghost vm-btn-xs" onClick={() => setVendorImage(null)}>Remove</button>}
                  <p className="vm-img-hint">Recommended: square image, min 400×400px</p>
                </div>
              </div>
              <p className="vm-section-label">Basic Info</p>
              <div className="vm-form-grid">
                <div className="vm-field"><label>Owner Name</label><input value={vendorForm.name || ""} onChange={e => setVF("name", e.target.value)} /></div>
                <div className="vm-field"><label>Shop Name</label><input value={vendorForm.shopName || ""} onChange={e => setVF("shopName", e.target.value)} /></div>
                <div className="vm-field"><label>Phone</label><input value={vendorForm.phoneNumber || ""} onChange={e => setVF("phoneNumber", e.target.value)} /></div>
                <div className="vm-field"><label>Email</label><input value={vendorForm.email || ""} onChange={e => setVF("email", e.target.value)} /></div>
                <div className="vm-field"><label>GSTIN</label><input value={vendorForm.gstin || ""} onChange={e => setVF("gstin", e.target.value)} /></div>
                <div className="vm-field"><label>FSSAI</label><input value={vendorForm.fssai || ""} onChange={e => setVF("fssai", e.target.value)} /></div>
                <div className="vm-field vm-field-full"><label>Description</label><textarea value={vendorForm.description || ""} onChange={e => setVF("description", e.target.value)} rows={3} /></div>
              </div>
              <p className="vm-section-label">Shop Address</p>
              <div className="vm-form-grid">
                <div className="vm-field"><label>Street</label><input value={vendorForm.shopAddress?.street || ""} onChange={e => setVFA("street", e.target.value)} /></div>
                <div className="vm-field"><label>Area</label><input value={vendorForm.shopAddress?.area || ""} onChange={e => setVFA("area", e.target.value)} /></div>
                <div className="vm-field"><label>City</label><input value={vendorForm.shopAddress?.city || ""} onChange={e => setVFA("city", e.target.value)} /></div>
                <div className="vm-field"><label>Pincode</label><input value={vendorForm.shopAddress?.pincode || ""} onChange={e => setVFA("pincode", e.target.value)} /></div>
              </div>
              <p className="vm-section-label">Home Address</p>
              <div className="vm-form-grid">
                <div className="vm-field"><label>Street</label><input value={vendorForm.homeAddress?.street || ""} onChange={e => setVFH("street", e.target.value)} /></div>
                <div className="vm-field"><label>Area</label><input value={vendorForm.homeAddress?.area || ""} onChange={e => setVFH("area", e.target.value)} /></div>
                <div className="vm-field"><label>City</label><input value={vendorForm.homeAddress?.city || ""} onChange={e => setVFH("city", e.target.value)} /></div>
                <div className="vm-field"><label>Pincode</label><input value={vendorForm.homeAddress?.pincode || ""} onChange={e => setVFH("pincode", e.target.value)} /></div>
              </div>
              <p className="vm-section-label">Timings</p>
              <div className="vm-form-grid">
                <div className="vm-field"><label>Open Time</label><input type="time" value={vendorForm.timings?.openTime || ""} onChange={e => setVFT("openTime", e.target.value)} /></div>
                <div className="vm-field"><label>Close Time</label><input type="time" value={vendorForm.timings?.closeTime || ""} onChange={e => setVFT("closeTime", e.target.value)} /></div>
              </div>
              <p className="vm-section-label">Settings</p>
              <div className="vm-toggles">
                {[{ label: "Active", key: "isActive" }, { label: "Return Policy", key: "returnPolicy" }, { label: "Verified", key: "isVerified" }].map(({ label, key }) => (
                  <label key={key} className="vm-toggle-row">
                    <span>{label}</span>
                    <div className={`vm-toggle ${vendorForm[key] ? "vm-toggle-on" : ""}`} onClick={() => setVF(key, !vendorForm[key])}>
                      <div className="vm-toggle-thumb" />
                    </div>
                  </label>
                ))}
              </div>
              <p className="vm-section-label">Approval Status</p>
              <select className="vm-select" value={vendorForm.status || "pending"} onChange={e => setVF("status", e.target.value)}>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="vm-modal-footer">
              <button className="vm-btn vm-btn-ghost" onClick={() => setSelectedVendor(null)}>Cancel</button>
              <button className="vm-btn vm-btn-primary" onClick={saveVendorEdit} disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
            </div>
          </div>
        </div>
      )}

      {/* ── PRODUCT EDIT MODAL ── */}
      {selectedProduct && (
        <div className="vm-modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="vm-modal vm-modal-sm" onClick={e => e.stopPropagation()}>
            <div className="vm-modal-header">
              <h3>📦 Edit Product</h3>
              <button className="vm-modal-close" onClick={() => setSelectedProduct(null)}>✕</button>
            </div>
            <div className="vm-modal-body">
              {(productForm.image || productImage) && (
                <div className="vm-current-img-wrap">
                  <img src={productImage ? URL.createObjectURL(productImage) : productForm.image} alt="product" className="vm-current-img" />
                </div>
              )}

              {/* WEIGHT TYPE TOGGLE */}
              <p className="vm-section-label">Product Type</p>
              
              <p className="vm-section-label">Pricing Mode</p>
              
              
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                {["market","manual"].map(mode => (
                  <button
                    key={mode}
                    type="button"
                    className={`vm-btn ${productForm.pricingMode === mode ? "vm-btn-primary" : "vm-btn-ghost"}`}
                    onClick={() => setPF("pricingMode", mode)}
                  >
                    {mode === "market" ? "📈 Market" : "✍️ Manual"}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                {["variable","fixed"].map(t => (
                  <button
                    key={t}
                    type="button"
                    className={`vm-btn ${productForm.weightType === t ? "vm-btn-primary" : "vm-btn-ghost"}`}
                    onClick={() => setPF("weightType", t)}
                  >
                    {t === "variable" ? "⚖️ Variable" : "📦 Fixed Pack"}
                  </button>
                ))}
              </div>

              <div className="vm-form-grid">
                <div className="vm-field vm-field-full"><label>Product Name</label><input value={productForm.name || ""} onChange={e => setPF("name", e.target.value)} /></div>
                <div className="vm-field"><label>Price (₹)</label><input
                    type="number"
                    value={productForm.price || ""}
                    onChange={e => setPF("price", Number(e.target.value))}
                    disabled={productForm.pricingMode === "market"} // ✅ ADD THIS
                  /></div>

                {productForm.weightType === "variable" ? (
                  <div className="vm-field">
                    <label>Unit</label>
                    <select className="vm-select" value={productForm.unit || "kg"} onChange={e => setPF("unit", e.target.value)}>
                      <option value="kg">kg</option>
                      <option value="litre">litre</option>
                      <option value="piece">piece</option>
                      <option value="pack">pack</option>
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="vm-field"><label>Min Weight (g)</label><input type="number" placeholder="e.g. 850" value={productForm.minWeight || ""} onChange={e => setPF("minWeight", e.target.value)} /></div>
                    <div className="vm-field"><label>Max Weight (g)</label><input type="number" placeholder="e.g. 900" value={productForm.maxWeight || ""} onChange={e => setPF("maxWeight", e.target.value)} /></div>
                    <div className="vm-field"><label>Pieces</label><input type="number" placeholder="e.g. 6" value={productForm.pieces || ""} onChange={e => setPF("pieces", e.target.value)} /></div>
                  </>
                )}

                <div className="vm-field"><label>Prep Time (mins)</label><input type="number" value={productForm.preparationTime || ""} onChange={e => setPF("preparationTime", Number(e.target.value))} /></div>
                <div className="vm-field"><label>Category</label><select className="vm-select" 
                  value={productForm.category || "general"}
                  onChange={e => setPF("category", e.target.value)}>
                  <option value="general">General</option>
                  <option value="chicken">Chicken</option>
                  <option value="mutton">Mutton</option>
                  <option value="fish">Fish</option>
                </select></div>
                <div className="vm-field vm-field-full"><label>Description</label><textarea value={productForm.description || ""} onChange={e => setPF("description", e.target.value)} rows={3} /></div>
                <div className="vm-field vm-field-full">
                  <label>Change Image</label>
                  <input type="file" accept="image/*" onChange={e => setProductImage(e.target.files[0])} className="vm-file-input" />
                </div>
              </div>

              <p className="vm-section-label">Availability</p>
              <div className="vm-toggles">
                <label className="vm-toggle-row">
                  <span>In Stock</span>
                  <div className={`vm-toggle ${productForm.isAvailable ? "vm-toggle-on" : ""}`} onClick={() => setPF("isAvailable", !productForm.isAvailable)}>
                    <div className="vm-toggle-thumb" />
                  </div>
                </label>
              </div>
            </div>
            <div className="vm-modal-footer">
              <button className="vm-btn vm-btn-ghost" onClick={() => setSelectedProduct(null)}>Cancel</button>
              <button className="vm-btn vm-btn-primary" onClick={saveProductEdit} disabled={saving}>{saving ? "Saving..." : "Save Product"}</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default VendorManagement;
