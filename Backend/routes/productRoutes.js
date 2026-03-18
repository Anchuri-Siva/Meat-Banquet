const express = require('express')
const productRoutes = express.Router()
const Product = require('../models/Product')
const Vendor = require('../models/Vendor')
const {authenticateVendor} = require('../middleware/authmiddleware')

productRoutes.post('/addproduct',authenticateVendor,async (req,res)=>{
    try {                                      
        const {name,image,price,preparationTime,unit,isAvailable,description} = req.body
        const vendorId = req.vendor.id
         const existingProduct = await Product.findOne({name: { $regex: new RegExp(`^${name}$`, 'i') },vendorId})
        if(existingProduct){
        return res.status(400).json({message:"Product already exists"})
        }                                          
              
        const addProduct = new Product({name,image,price,preparationTime,unit,isAvailable,vendorId,description})

        const saveProduct = await addProduct.save()
        await Vendor.findByIdAndUpdate(
            vendorId,
            {$push: {itemMenu:saveProduct._id}}
        )
        res.status(201).json({message:"Item is save",item:saveProduct})
        
    } catch (err) {
        res.status(500).json({error:err.message})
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
                $match:{isAvailable:true}
            },
            {
                $group:{
                    _id: "$name",
                    productId:{$first:"$_id"},
                    name:{$first:"$name"},
                    image:{$first:"$image"},
                    unit:{$first:"$unit"},
                    lowestPrice:{$min:"$price"},
                    

                }
            },
            {
                $project:{
                    _id:0,
                    productId:1,
                    name:1,
                    image:1,
                    unit:1,
                    lowestPrice:1
                }
            },
            {
                $sort:{name:1}
            }
        ])
        res.status(200).json({
            message:"Produts with lowest price.",
            Count:products.length,
            products:products})
    } catch (error) {
        res.status(500).json({err:error.message})
    }
})

productRoutes.get('/products/:vendorId', async (req,res)=>{
    try {
        const vendorId = req.params.vendorId
        const products = await Product.find({vendorId:vendorId})
        if(!products || products.length === 0){
            return res.status(404).json({message:"Add products"})
        }
        res.status(200).json({message:"Products list",productlist:products})
    } catch (error) {
        res.status(500).json({message:error.message})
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











