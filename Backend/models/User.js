const mongoose = require('mongoose')

const schema = mongoose.Schema({
    name:{type:String, trim:true},
    email:{type:String,unique:true},
    password:String,
    phoneNumber:String,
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






