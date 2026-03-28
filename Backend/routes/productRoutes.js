const express = require('express')
const productRoutes = express.Router()
const Product = require('../models/Product')
const Vendor = require('../models/Vendor')
const {authenticateVendor} = require('../middleware/authmiddleware')

const upload = require("../middleware/upload")

productRoutes.post("/addproduct",authenticateVendor,upload.single("image"),
  async (req, res) => {

    try {

      const {
        name,
        price,
        preparationTime,
        unit,
        description
      } = req.body

      const vendorId = req.vendor.id

      const image = req.file?.path

      const existingProduct = await Product.findOne({
        name: { $regex: new RegExp(`^${name}$`, "i") },
        vendorId
      })

      if (existingProduct) {
        return res.status(400).json({
          message: "Product already exists"
        })
      }

      const addProduct = new Product({
        name,
        image,
        price,
        preparationTime,
        unit,
        description,
        vendorId,
        isAvailable: true
      })

      const saveProduct = await addProduct.save()

      await Vendor.findByIdAndUpdate(
        vendorId,
        { $push: { itemMenu: saveProduct._id } }
      )

      res.status(201).json({
        message: "Item saved",
        item: saveProduct
      })

    } catch (err) {

      console.log(err)

      res.status(500).json({
        error: err.message
      })

    }

})

productRoutes.get('/allproducts', async (req,res) =>{
    try {
        const products = await Product.find()
        res.status(200).json(products)

    } catch (err) {
        res.status(500).json({error:err.message})
    }
})
productRoutes.get('/lowest', async (req,res)=>{
    try {

        const products = await Product.aggregate([

            {
                $match: { isAvailable: true }
            },

            {
                $addFields: {
                    normalizedName: {
                        $toLower: { $trim: { input: "$name" } }
                    }
                }
            },

            // ✅ Sort by price ascending FIRST
            {
                $sort: { price: 1 }
            },

            {
                $group: {
                    _id: "$normalizedName",
                    productId: { $first: "$_id" },
                    name: { $first: "$name" },
                    image: { $first: "$image" }, // now correct image
                    unit: { $first: "$unit" },
                    lowestPrice: { $first: "$price" } // no need $min now
                }
            },

            {
                $project: {
                    _id: 0,
                    productId: 1,
                    name: 1,
                    image: 1,
                    unit: 1,
                    lowestPrice: 1
                }
            },

            {
                $sort: { name: 1 }
            }

        ])

        res.status(200).json({
            message: "Products with lowest price.",
            Count: products.length,
            products
        })

    } catch (error) {
        res.status(500).json({ err: error.message })
    }
})
productRoutes.get('/products/:vendorId', async (req,res)=>{
    try {
        const vendorId = req.params.vendorId
        const products = await Product.find({vendorId:vendorId}).sort({ createdAt: -1 })
        if(!products || products.length === 0){
            return res.status(404).json({message:"Add products"})
        }
        res.status(200).json({message:"Products list",productlist:products})
    } catch (error) {
        res.status(500).json({message:error.message})
    }
})

productRoutes.put("/:id",authenticateVendor,upload.single("image"),
  async (req, res) => {

    try {

      const { id } = req.params
      const vendorId = req.vendor.id

      const {
        name,
        price,
        preparationTime,
        unit,
        description,
        isAvailable
      } = req.body

      const product = await Product.findById(id)

      if (!product) {
        return res.status(404).json({ message: "Product not found" })
      }

      // 🔒 Ensure vendor owns this product
      if (product.vendorId.toString() !== vendorId) {
        return res.status(403).json({ message: "Unauthorized" })
      }

      // ✅ Update fields
      product.name = name || product.name
      product.price = price || product.price
      product.unit = unit || product.unit
      product.description = description || product.description
      product.preparationTime = preparationTime || product.preparationTime
      product.isAvailable = isAvailable ?? product.isAvailable

      // ✅ If new image uploaded
      if (req.file) {
        product.image = req.file.path
      }

      const updatedProduct = await product.save()

      res.status(200).json({
        message: "Product updated successfully",
        product: updatedProduct
      })

    } catch (error) {
      res.status(500).json({ message: error.message })
    }
})

productRoutes.delete("/:id",authenticateVendor,async (req, res) => {

    try {

      const { id } = req.params
      const vendorId = req.vendor.id

      const product = await Product.findById(id)

      if (!product) {
        return res.status(404).json({ message: "Product not found" })
      }

      if (product.vendorId.toString() !== vendorId) {
        return res.status(403).json({ message: "Unauthorized" })
      }

      await Product.findByIdAndDelete(id)

      // 🧹 Remove from vendor menu
      await Vendor.findByIdAndUpdate(vendorId, {
        $pull: { itemMenu: id }
      })

      res.status(200).json({
        message: "Product deleted successfully"
      })

    } catch (error) {
      res.status(500).json({ message: error.message })
    }
})

productRoutes.get('/:id', async (req,res)=>{
    try {
        const product = await Product.findById(req.params.id)
        if(!product){
            return res.status(404).json({message:"Product not found"})
        }
        res.status(200).json({message:"Single Product",product:product})
    } catch (error) {
        res.status(500).json({message:error.message})
    }
})


module.exports = productRoutes











