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
        productId:{
            type:mongoose.Schema.Types.ObjectId,
            ref:'Product'
        },
        quantity:Number,
        price:Number
    }],

    // 🔥 NEW
    itemsTotal:{
        type:Number,
        default:0
    },

    packagingCharge:{
        type:Number,
        default:0
    },

    deliveryCharges:{
        type:Number,
        default:30
    },

    totalAmount:Number,

    deliveryAddress:{
        phoneNumber:{type:String, trim:true},
        street:{type:String, trim:true},
        area:{type:String, trim:true, required:true},
        city:{type:String, trim:true},
        pincode:{type:String, trim:true}
    },

    status:{
        type:String,
        enum:['placed', 'preparing', 'out for delivery', 'delivered', 'cancelled'],
        default:'placed'
    },

    settlementStatus: {
        type: String,
        enum: ["pending", "paid"],
        default: "pending"
    },

    estimatedDeliveryTime:Number

},{timestamps:true})

const Order = mongoose.model("Order",schema)
module.exports = Order



