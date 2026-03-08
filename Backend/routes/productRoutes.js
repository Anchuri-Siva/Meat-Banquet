const express = require('express')
const productRoutes = express.Router()
const Product = require('../models/Product')
const {authenticateVendor} = require('../middleware/authmiddleware')

productRoutes.post('/addproduct',authenticateVendor,async (req,res)=>{
    try {
        const {name,image,price,preparationTime,unit,isAvailable} = req.body
        const vendorId = req.vendor.id
        const addProduct = new Product({name,image,price,preparationTime,unit,isAvailable,vendorId})
        const saveProduct = await addProduct.save()
        res.status(201).json({message:"Item is save",item:saveProduct})
        
    } catch (err) {
        res.status(500).json({error:err.message})
    }
    
})

productRoutes.get('/allproducts', async (req,res) =>{
    try {
        const products = await Product.find()
        res.status(201).json(products)

    } catch (err) {
        res.status(500).json({error:err.message})
    }
})

module.exports = productRoutes











