const express = require('express')
const productRoutes = express.Router()
const Product = require('../models/Product')
const Vendor = require('../models/Vendor')
const { authenticateVendor } = require('../middleware/authmiddleware')
const upload = require("../middleware/upload")
const {getLowestCache, setLowestCache, invalidateCache} = require('../utils/cache')
const MarketPrice = require('../models/MarketPrice')
const { calculatePrice } = require('../utils/priceCalculator')


// ──────────────────────────────────────────────────────────────

const parseFixedWeight = (body) => {
    const fw = {}
    if (body.minWeight !== undefined && body.minWeight !== "")
        fw.minWeight = Number(body.minWeight)
    if (body.maxWeight !== undefined && body.maxWeight !== "")
        fw.maxWeight = Number(body.maxWeight)
    if (body.pieces !== undefined && body.pieces !== "")
        fw.pieces = Number(body.pieces)
    return Object.keys(fw).length > 0 ? fw : undefined
}

// ─── ADD PRODUCT ─────────────────────────────────────────────
productRoutes.post("/addproduct", authenticateVendor, upload.single("image"), async (req, res) => {
    try {
        const { name, price, preparationTime, description, weightType, unit, category } = req.body
        const vendorId = req.vendor.id
        const image = req.file?.path

        const existingProduct = await Product.findOne({
            name: { $regex: new RegExp(`^${name}$`, "i") },
            vendorId
        })
        if (existingProduct) {
            return res.status(400).json({ message: "Product already exists" })
        }

        const type = weightType === 'fixed' ? 'fixed' : 'variable'

        if (type === 'variable' && !unit) {
            return res.status(400).json({ message: "Unit is required for variable weight products" })
        }

        const normalizedCategory = category?.toLowerCase() || 'general'

        const market = await MarketPrice.findOne({ item: normalizedCategory })

        const currentMarketPrice = market?.todayPrice || 0
        const calculatedPrice = calculatePrice(
                {
                    basePrice: Number(price),
                    lastMarketPrice: currentMarketPrice,
                    pricingMode: 'market'
                },
                currentMarketPrice
            )
        const productData = {
                name,
                image,
                price: calculatedPrice,
                basePrice: Number(price),
                lastMarketPrice: currentMarketPrice,
                preparationTime: preparationTime ? Number(preparationTime) : undefined,
                description,
                vendorId,
                isAvailable: true,
                weightType: type,
                category: normalizedCategory
            }

        if (type === 'variable') {
            productData.unit = unit
        } else {
            const fw = parseFixedWeight(req.body)
            if (!fw || Object.keys(fw).length === 0) {
                return res.status(400).json({
                    message: "Fixed weight products must have at least one of: minWeight, maxWeight, or pieces"
                })
            }
            productData.fixedWeight = fw
        }

        const addProduct = new Product(productData)
        const saveProduct = await addProduct.save()
        await Vendor.findByIdAndUpdate(vendorId, { $push: { itemMenu: saveProduct._id } })

        invalidateCache() // 👈 bust cache when product is added

        res.status(201).json({ message: "Item saved", item: saveProduct })
    } catch (err) {
        console.log(err)
        res.status(500).json({ error: err.message })
    }
})

// ─── GET ALL PRODUCTS ────────────────────────────────────────
productRoutes.get('/allproducts', async (req, res) => {
    try {
        const products = await Product.find()
        res.status(200).json(products)
    } catch (err) {
        res.status(500).json({ error: err.message })
    }
})

// ─── LOWEST PRICE ────────────────────────────────────────────
productRoutes.get('/lowest', async (req, res) => {
    try {
        const category = (req.query.category || 'chicken').toLowerCase()

        const cached = getLowestCache(category)
        if (cached) {
            return res.status(200).json({
                message: "Products with lowest price.",
                Count: cached.length,
                products: cached
            })
        }

        const matchStage = {
            "vendor.status": "approved",
            category
        }

        const products = await Product.aggregate([
            {
                $lookup: {
                    from: "vendors",
                    localField: "vendorId",
                    foreignField: "_id",
                    as: "vendor"
                }
            },
            { $unwind: "$vendor" },

            { $match: matchStage },

            {
                $addFields: {
                    normalizedName: {
                        $toLower: { $trim: { input: "$name" } }
                    },
                    // out of stock ONLY when no vendor marks this product available —
                    // a vendor being closed right now (isActive: false) does NOT count as out of stock
                    inStock: "$isAvailable"
                }
            },

            // in-stock vendor's doc sorts first within each name group, then cheapest, then freshest
            { $sort: { inStock: -1, price: 1, updatedAt: -1 } },

            {
                $group: {
                    _id: "$normalizedName",
                    productId: { $first: "$_id" },
                    name: { $first: "$name" },
                    image: { $first: "$image" },
                    unit: { $first: "$unit" },
                    weightType: { $first: "$weightType" },
                    fixedWeight: { $first: "$fixedWeight" },
                    lowestPrice: { $first: "$price" },
                    inStock: { $first: "$inStock" },
                    updatedAt: { $max: "$updatedAt" }
                }
            },

            {
                $project: {
                    _id: 0,
                    productId: 1,
                    name: 1,
                    image: 1,
                    unit: 1,
                    weightType: 1,
                    fixedWeight: 1,
                    lowestPrice: 1,
                    inStock: 1,
                    updatedAt: 1
                }
            },

            { $sort: { name: 1 } }
        ])

        setLowestCache(category, products)

        res.status(200).json({
            message: "Products with lowest price.",
            Count: products.length,
            products
        })

    } catch (error) {
        res.status(500).json({ err: error.message })
    }
})

// ─── VALIDATE CART (pre-checkout revalidation) ────────────────
productRoutes.post('/validate-cart', async (req, res) => {
    try {
        const { items } = req.body

        if (!items || items.length === 0) {
            return res.status(400).json({ message: "No items to validate" })
        }

        const products = await Product.find({
            _id: { $in: items.map(i => i.productId) }
        }).populate('vendorId', 'shopName isActive status')

        const productMap = {}
        products.forEach(p => { productMap[p._id.toString()] = p })

        const issues = []

        const validatedItems = items.map(item => {
            const product = productMap[item.productId]

            if (!product) {
                issues.push({ productId: item.productId, name: item.name, reason: "removed" })
                return null
            }

            if (item.vendorId && product.vendorId._id.toString() !== item.vendorId.toString()) {
                issues.push({ productId: item.productId, name: product.name, reason: "vendor_mismatch" })
                return null
            }

            if (!product.isAvailable) {
                issues.push({ productId: item.productId, name: product.name, reason: "out_of_stock" })
                return null
            }

            if (item.price !== undefined && Number(item.price) !== product.price) {
                issues.push({
                    productId: item.productId,
                    name: product.name,
                    reason: "price_changed",
                    oldPrice: item.price,
                    newPrice: product.price
                })
            }

            return {
                productId:      product._id.toString(),
                name:           product.name,
                price:          product.price,          // ✅ always the authoritative current price
                isAvailable:    product.isAvailable,
                vendorId:       product.vendorId._id.toString(),
                vendorShopName: product.vendorId.shopName
            }
        }).filter(Boolean)

        res.json({
            success: true,
            valid: issues.length === 0,
            issues,
            items: validatedItems
        })

    } catch (err) {
        res.status(500).json({ message: err.message })
    }
})

// ─── PRODUCTS BY VENDOR ──────────────────────────────────────
productRoutes.get('/products/:vendorId', async (req, res) => {
    try {
        const vendorId = req.params.vendorId
        const products = await Product.find({ vendorId }).sort({ createdAt: -1 })
        if (!products || products.length === 0) {
            return res.status(404).json({ message: "Add products" })
        }
        res.status(200).json({ message: "Products list", productlist: products })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── UPDATE PRODUCT ──────────────────────────────────────────
productRoutes.put("/:id", authenticateVendor, upload.single("image"), async (req, res) => {
    try {
        const { id } = req.params
        const vendorId = req.vendor.id

        const product = await Product.findById(id)
        if (!product) return res.status(404).json({ message: "Product not found" })
        if (product.vendorId.toString() !== vendorId) return res.status(403).json({ message: "Unauthorized" })

        const { name, price, preparationTime, unit, description, isAvailable, weightType, category } = req.body

        if (name)                          product.name = name
        if (category) {
            product.category = category.toLowerCase()
        }
        if (price!== undefined) {
            if (product.pricingMode === 'market') {
                const market = await MarketPrice.findOne({ item: product.category })
                const currentMarketPrice = market?.todayPrice || 0

                product.basePrice = Number(price)
                product.price = calculatePrice(product, currentMarketPrice)
                product.lastMarketPrice = currentMarketPrice
            } else {
                product.price = Number(price)
            }
        }
                if (description !== undefined)     product.description = description
        if (preparationTime)               product.preparationTime = Number(preparationTime)
        if (isAvailable !== undefined)     product.isAvailable = isAvailable

        const newType = weightType || product.weightType
        if (newType === 'variable') {
            product.weightType = 'variable'
            if (unit) product.unit = unit
            product.fixedWeight = undefined
        } else if (newType === 'fixed') {
            product.weightType = 'fixed'
            product.unit = undefined
            const fw = parseFixedWeight(req.body)
            if (fw && Object.keys(fw).length > 0) {
                product.fixedWeight = {
                    ...product.fixedWeight?.toObject?.() ?? product.fixedWeight ?? {},
                    ...fw
                }
            }
        }

        if (req.file?.path) {
            product.image = req.file.path
        }

        const updatedProduct = await product.save()

        invalidateCache() // 👈 bust cache when product is updated

        res.status(200).json({ message: "Product updated successfully", product: updatedProduct })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// PATCH /product/:id/pricing-mode
productRoutes.patch("/:id/pricing-mode", authenticateVendor, async (req, res) => {
    try {
    const { mode } = req.body // 'market' or 'manual'

        const product = await Product.findById(req.params.id)
        if (!product) return res.status(404).json({ message: "Product not found" })

        if (product.vendorId.toString() !== req.vendor.id) {
        return res.status(403).json({ message: "Unauthorized" })
        }

        if (!['market', 'manual'].includes(mode)) {
        return res.status(400).json({ message: "Invalid mode" })
        }

        const previousMode = product.pricingMode

        // ✅ APPLY MODE
        product.pricingMode = mode

        // =========================
        // 🔥 SWITCH → MARKET
        // =========================
        if (mode === 'market') {

        // 👉 Coming from manual → market
        if (previousMode !== 'market') {
            product.basePrice = product.price   // fresh anchor
            product.lastMarketPrice = null
        }

        const market = await MarketPrice.findOne({ item: product.category })
        const currentMarketPrice = market?.todayPrice || 0

        const newPrice = calculatePrice(product, currentMarketPrice)

        if (!Number.isFinite(newPrice)) {
            return res.status(400).json({ message: "Price calculation failed" })
        }

        product.price = newPrice
        product.lastMarketPrice = currentMarketPrice
        }

        // =========================
        // 🔒 SWITCH → MANUAL
        // =========================
        if (mode === 'manual') {
        // 👉 Freeze current price (no change needed)
        // basePrice remains as history (useful if switched back later)
        }

        await product.save()

        res.json({ message: "Pricing mode updated", product })

        } catch (err) {
        console.log("❌ Pricing mode error:", err.message)
        res.status(500).json({ error: err.message })
        }
})

// ─── DELETE PRODUCT ──────────────────────────────────────────
productRoutes.delete("/:id", authenticateVendor, async (req, res) => {
    try {
        const { id } = req.params
        const vendorId = req.vendor.id

        const product = await Product.findById(id)
        if (!product) return res.status(404).json({ message: "Product not found" })
        if (product.vendorId.toString() !== vendorId) return res.status(403).json({ message: "Unauthorized" })

        await Product.findByIdAndDelete(id)
        await Vendor.findByIdAndUpdate(vendorId, { $pull: { itemMenu: id } })

        invalidateCache() // 👈 bust cache when product is deleted

        res.status(200).json({ message: "Product deleted successfully" })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

// ─── GET SINGLE PRODUCT ──────────────────────────────────────
productRoutes.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
        if (!product) return res.status(404).json({ message: "Product not found" })
        res.status(200).json({ message: "Single Product", product })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

module.exports = productRoutes