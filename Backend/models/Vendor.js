const mongoose = require('mongoose')

const schema = mongoose.Schema({

    name:{type:String, trim:true, required:true},
    shopname:{type:String, trim:true, required:true},
    email:{type:String, trim:true, required:true},
    password:{type:String, trim:true, required:true},
    number:{type:String, trim:true, required:true},
    gstin:{type:String,unique:true,required:true},
    fssai:{type:String,unique:true,required:true},
    address:{
        street:{type:String, trim:true, required:true},
        area:{type:String, trim:true, required:true},
        city:{type:String, trim:true, required:true},
        pincode:{type:String, trim:true}
    },
    timings:{
        opentime:{type:String, trim:true, required:true},
        closingtime:{type:String, trim:true, required:true},
    },
    isActive:{type:Boolean, default:true,required:true},
    isFssaiVerified:{type:Boolean, default:false,required:true},
    itemMenu:[],
},{timestamps:true})


const Vendor = mongoose.model("Vendor",schema)
module.exports = Vendor


