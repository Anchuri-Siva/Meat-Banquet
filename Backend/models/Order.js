const mongoose = require('mongoose')

const schema = mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Users-Data'
    },
    vendorId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Vendor'
    },
    items:[{
        productId:{type:mongoose.Schema.Types.ObjectId,
        ref:'Product'},
        quantity:Number,
        price:Number
    }],
    totalAmount:Number,
    deliveryAddress:{
        street:String,
        area:String,
        city:String,
        pincode:String
    },
    status:{
        type:String,
        enum:['placed', 'preparing', 'out for delivery', 'delivered', 'cancelled'],
        default:'placed'
    },
    estimatedDeliveryTime:Number
},{timestamps:true})

const Order = mongoose.model("Order",schema)
module.exports = Order



