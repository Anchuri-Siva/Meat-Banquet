const mongoose = require('mongoose')

const schema = mongoose.Schema({
    name:{type:String, trim:true, required:true},
    email:{type:String,unique:true,required:true},
    password:{type:String, trim:true, required:true},
    phoneNumber:{type:String, trim:true, required:true},
    address:{
        street:String,
        area:String,
        city:String,
        pincode:String
    },
    cartItems:[],
    favirote:{
        stores: [],
        items: []
    }

},{timestamps:true})

const User = mongoose.model("Users-Data",schema)


module.exports = User






