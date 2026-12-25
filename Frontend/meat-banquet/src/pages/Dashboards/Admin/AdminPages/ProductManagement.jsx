import React, { useEffect, useState } from "react";
import Axios from "axios";
import "./ProductManagement.css";

function fixedWeightLabel(fw) {
  if (!fw) return "—";
  const parts = [];
  if (fw.minWeight && fw.maxWeight) parts.push(`${fw.minWeight}g–${fw.maxWeight}g`);
  else if (fw.minWeight) parts.push(`${fw.minWeight}g`);
  else if (fw.maxWeight) parts.push(`${fw.maxWeight}g`);
  if (fw.pieces) parts.push(`${fw.pieces} pcs`);
  return parts.join(" · ") || "—";
}

const CATEGORIES = ["all", "chicken", "mutton", "fish", "general"];

function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all"); // all | in | out

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productForm, setProductForm] = useState({});
  const [productImage, setProductImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const token = localStorage.getItem("adminToken");

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category !== "all") params.set("category", category);
      if (vendorFilter !== "all") params.set("vendorId", vendorFilter);
      if (stockFilter !== "all") params.set("stock", stockFilter);

      const res = await Axios.get(
        `${import.meta.env.VITE_ADMIN_ALL_PRODUCTS_URL}?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProducts(res.data.data || []);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendors = async () => {
    try {
      const res = await Axios.get(
        `${import.meta.env.VITE_GET_PENDING_VENDORS_URL}?status=approved`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setVendors(res.data.data || []);
    } catch (err) {
      console.log(err.message);
    }
  };

  useEffect(() => { fetchVendors(); }, []);

  // debounce search + refetch on filter change
  useEffect(() => {
    const t = setTimeout(fetchProducts, 300);
    return () => clearTimeout(t);
  }, [search, category, vendorFilter, stockFilter]);

  const openEdit = (product) => {
    setSelectedProduct(product);
    setProductForm({
      ...product,
      pricingMode: product.pricingMode || "manual",
      minWeight: product.fixedWeight?.minWeight || "",
      maxWeight: product.fixedWeight?.maxWeight || "",
      pieces: product.fixedWeight?.pieces || ""
    });
    setProductImage(null);
  };

  const setPF = (k, v) => setProductForm((p) => ({ ...p, [k]: v }));

  const saveProduct = async () => {
    try {
      setSaving(true);
      const fd = new FormData();

      if (productForm.pricingMode === "manual") {
        if (productForm.price !== undefined && productForm.price !== "" && !Number.isNaN(Number(productForm.price))) {
          fd.append("price", productForm.price);
        }
      }

      ["name", "description", "category", "preparationTime", "isAvailable", "weightType", "pricingMode"].forEach((k) => {
        if (productForm[k] !== undefined && productForm[k] !== null && typeof productForm[k] !== "object") {
          fd.append(k, productForm[k]);
        }
      });

      if (productForm.weightType === "variable") {
        if (productForm.unit) fd.append("unit", productForm.unit);
      } else {
        if (productForm.minWeight !== "") fd.append("minWeight", productForm.minWeight);
        if (productForm.maxWeight !== "") fd.append("maxWeight", productForm.maxWeight);
        if (productForm.pieces !== "") fd.append("pieces", productForm.pieces);
      }

      if (productImage) fd.append("image", productImage);

      await Axios.put(
        `${import.meta.env.VITE_UPDATE_PRODUCT_URL}/${selectedProduct._id}`,
        fd,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSelectedProduct(null);
      setProductImage(null);
      fetchProducts();
    } catch (err) {
      console.log(err.message);
    } finally {
      setSaving(false);
    }
  };

  const quickToggleStock = async (product) => {
    try {
      setTogglingId(product._id);
      const fd = new FormData();
      fd.append("isAvailable", !product.isAvailable);
      await Axios.put(
        `${import.meta.env.VITE_UPDATE_PRODUCT_URL}/${product._id}`,
        fd,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchProducts();
    } catch (err) {
      console.log(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This can't be undone.`)) return;
    try {
      setDeleting(product._id);
      await Axios.delete(
        `${import.meta.env.VITE_ADMIN_DELETE_PRODUCT_URL}/${product.vendorId._id}/product/${product._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchProducts();
    } catch (err) {
      console.log(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const inStockCount = products.filter((p) => p.isAvailable).length;
  const outStockCount = products.length - inStockCount;

  return (
    <div className="pm-container">
      <h2 className="pm-title">📦 Product Management</h2>

      {/* SUMMARY */}
      <div className="pm-summary">
        <div className="pm-summary-card">
          <span className="pm-summary-num">{products.length}</span>
          <span className="pm-summary-label">Total shown</span>
        </div>
        <div className="pm-summary-card pm-summary-card--green">
          <span className="pm-summary-num">{inStockCount}</span>
          <span className="pm-summary-label">In stock</span>
        </div>
        <div className="pm-summary-card pm-summary-card--red">
          <span className="pm-summary-num">{outStockCount}</span>
          <span className="pm-summary-label">Out of stock</span>
        </div>
      </div>

      {/* FILTERS */}
      <div className="pm-filters">
        <div className="pm-search">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Search product name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && <button onClick={() => setSearch("")}>✕</button>}
        </div>

        <div className="pm-filter-row">
          <select className="pm-select" value={vendorFilter} onChange={(e) => setVendorFilter(e.target.value)}>
            <option value="all">All vendors</option>
            {vendors.map((v) => (
              <option key={v._id} value={v._id}>{v.shopName}</option>
            ))}
          </select>

          <select className="pm-select" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === "all" ? "All categories" : c.charAt(0).toUpperCase() + c.slice(1)}</option>
            ))}
          </select>

          <div className="pm-stock-tabs">
            {[
              { key: "all", label: "All" },
              { key: "in", label: "In stock" },
              { key: "out", label: "Out of stock" },
            ].map((t) => (
              <button
                key={t.key}
                className={`pm-stock-tab ${stockFilter === t.key ? "pm-stock-tab-active" : ""}`}
                onClick={() => setStockFilter(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && <p className="pm-loading">Loading products…</p>}
      {!loading && products.length === 0 && <p className="pm-empty">No products match these filters</p>}

      {/* PRODUCT LIST */}
      <div className="pm-list">
        {products.map((p) => (
          <div key={p._id} className={`pm-card ${!p.isAvailable ? "pm-card--oos" : ""}`}>
            <div className="pm-card-img-wrap">
              {p.image ? <img src={p.image} alt={p.name} className="pm-card-img" /> : <div className="pm-card-img-placeholder">📦</div>}
              {!p.isAvailable && <span className="pm-oos-ribbon">Out of Stock</span>}
            </div>

            <div className="pm-card-body">
              <div className="pm-card-top">
                <div>
                  <p className="pm-card-name">{p.name}</p>
                  <p className="pm-card-vendor">🏪 {p.vendorId?.shopName || "Unknown vendor"}</p>
                </div>
                <p className="pm-card-price">₹{p.price}</p>
              </div>

              <div className="pm-card-meta">
                <span className="pm-pill pm-pill-blue">{p.category}</span>
                <span className="pm-pill pm-pill-purple">
                  {p.weightType === "fixed" ? `Fixed · ${fixedWeightLabel(p.fixedWeight)}` : `/ ${p.unit}`}
                </span>
                <span className="pm-pill pm-pill-blue">
                  {p.pricingMode === "market" ? "📈 Market" : "✍️ Manual"}
                </span>
              </div>

              <div className="pm-card-actions">
                <button
                  className={`pm-stock-btn ${p.isAvailable ? "pm-stock-btn--in" : "pm-stock-btn--out"}`}
                  onClick={() => quickToggleStock(p)}
                  disabled={togglingId === p._id}
                >
                  {togglingId === p._id ? "…" : p.isAvailable ? "✓ In Stock" : "✕ Out of Stock"}
                </button>
                <button className="pm-btn pm-btn-secondary" onClick={() => openEdit(p)}>✏️ Edit</button>
                <button
                  className="pm-btn pm-btn-danger"
                  onClick={() => deleteProduct(p)}
                  disabled={deleting === p._id}
                >
                  {deleting === p._id ? "…" : "🗑️"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* EDIT MODAL */}
      {selectedProduct && (
        <div className="pm-modal-overlay" onClick={() => setSelectedProduct(null)}>
          <div className="pm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pm-modal-header">
              <h3>✏️ Edit Product</h3>
              <button className="pm-modal-close" onClick={() => setSelectedProduct(null)}>✕</button>
            </div>

            <div className="pm-modal-body">
              <p className="pm-modal-vendor">🏪 {selectedProduct.vendorId?.shopName}</p>

              {(productForm.image || productImage) && (
                <div className="pm-current-img-wrap">
                  <img
                    src={productImage ? URL.createObjectURL(productImage) : productForm.image}
                    alt="product"
                    className="pm-current-img"
                  />
                </div>
              )}

              <p className="pm-section-label">Pricing Mode</p>
              <div className="pm-btn-toggle-row">
                {["market", "manual"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`pm-toggle-btn ${productForm.pricingMode === mode ? "pm-toggle-btn-active" : ""}`}
                    onClick={() => setPF("pricingMode", mode)}
                  >
                    {mode === "market" ? "📈 Market" : "✍️ Manual"}
                  </button>
                ))}
              </div>

              <p className="pm-section-label">Product Type</p>
              <div className="pm-btn-toggle-row">
                {["variable", "fixed"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`pm-toggle-btn ${productForm.weightType === t ? "pm-toggle-btn-active" : ""}`}
                    onClick={() => setPF("weightType", t)}
                  >
                    {t === "variable" ? "⚖️ Variable" : "📦 Fixed Pack"}
                  </button>
                ))}
              </div>

              <div className="pm-form-grid">
                <div className="pm-field pm-field-full">
                  <label>Product Name</label>
                  <input value={productForm.name || ""} onChange={(e) => setPF("name", e.target.value)} />
                </div>

                <div className="pm-field">
                  <label>Price (₹)</label>
                  <input
                    type="number"
                    value={productForm.price || ""}
                    onChange={(e) => setPF("price", Number(e.target.value))}
                    disabled={productForm.pricingMode === "market"}
                  />
                </div>

                {productForm.weightType === "variable" ? (
                  <div className="pm-field">
                    <label>Unit</label>
                    <select className="pm-select-field" value={productForm.unit || "kg"} onChange={(e) => setPF("unit", e.target.value)}>
                      <option value="kg">kg</option>
                      <option value="litre">litre</option>
                      <option value="piece">piece</option>
                      <option value="pack">pack</option>
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="pm-field">
                      <label>Min Weight (g)</label>
                      <input type="number" value={productForm.minWeight || ""} onChange={(e) => setPF("minWeight", e.target.value)} />
                    </div>
                    <div className="pm-field">
                      <label>Max Weight (g)</label>
                      <input type="number" value={productForm.maxWeight || ""} onChange={(e) => setPF("maxWeight", e.target.value)} />
                    </div>
                    <div className="pm-field">
                      <label>Pieces</label>
                      <input type="number" value={productForm.pieces || ""} onChange={(e) => setPF("pieces", e.target.value)} />
                    </div>
                  </>
                )}

                <div className="pm-field">
                  <label>Category</label>
                  <select className="pm-select-field" value={productForm.category || "general"} onChange={(e) => setPF("category", e.target.value)}>
                    <option value="general">General</option>
                    <option value="chicken">Chicken</option>
                    <option value="mutton">Mutton</option>
                    <option value="fish">Fish</option>
                  </select>
                </div>

                <div className="pm-field">
                  <label>Prep Time (mins)</label>
                  <input type="number" value={productForm.preparationTime || ""} onChange={(e) => setPF("preparationTime", Number(e.target.value))} />
                </div>

                <div className="pm-field pm-field-full">
                  <label>Description</label>
                  <textarea rows={3} value={productForm.description || ""} onChange={(e) => setPF("description", e.target.value)} />
                </div>

                <div className="pm-field pm-field-full">
                  <label>Change Image</label>
                  <input type="file" accept="image/*" className="pm-file-input" onChange={(e) => setProductImage(e.target.files[0])} />
                </div>
              </div>

              <p className="pm-section-label">Availability</p>
              <label className="pm-toggle-row">
                <span>In Stock</span>
                <div
                  className={`pm-toggle ${productForm.isAvailable ? "pm-toggle-on" : ""}`}
                  onClick={() => setPF("isAvailable", !productForm.isAvailable)}
                >
                  <div className="pm-toggle-thumb" />
                </div>
              </label>
            </div>

            <div className="pm-modal-footer">
              <button className="pm-btn pm-btn-ghost" onClick={() => setSelectedProduct(null)}>Cancel</button>
              <button className="pm-btn pm-btn-primary" onClick={saveProduct} disabled={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductManagement;