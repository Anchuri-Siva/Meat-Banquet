const mongoose = require('mongoose')

const schema = mongoose.Schema({
    vendorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Vendor'
    },
    name:{type:String,trim:true,required:true,index:true},
    image:String,
    price:{type:Number,required:true},
    unit:{
        type:String,
        enum:['kg', 'litre', 'piece', 'pack']
    },
    preparationTime:Number,
    description:{type:String,trim:true},
    isAvailable:{type:Boolean,default:true},
    category:{
        type:String,
        default:'General'
    }


},{timestamps:true})

const Product = mongoose.model("Product",schema)

module.exports = Product



