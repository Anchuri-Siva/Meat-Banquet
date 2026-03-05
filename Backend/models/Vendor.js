const mongoose = require('mongoose')

const schema = mongoose.Schema({

    name:{type:String,trim:true},
    shopname:{type:String,trim:true},
    email:{type:String,unique:true},
    password:String,
    number:{type:String,unique:true},
    gstin:{type:String,unique:true},
    fssai:{type:String,unique:true},
    address:{
        street:{type:String,trim:true},
        area:{type:String,trim:true},
        city:{type:String,trim:true},
        pincode:String
    },
    timings:{
        opentime:String,
        closingtime:String
    },
    isActive:{type:Boolean, default:true},
    isFssaiVerified:{type:Boolean, default:false},
    itemMenu:[],
},{timestamps:true})


const Vendor = mongoose.model("Vendor",schema)
module.exports = Vendor


