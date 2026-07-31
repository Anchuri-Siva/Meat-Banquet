const mongoose = require('mongoose')

const schema = mongoose.Schema({
    requestId: {
        type: String,
        unique: true,
        sparse: true 
        },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users-Data'
    },
    vendorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
    },
    // add these fields to your existing Order schema, alongside status/settlementStatus

    deliveryAgent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'DeliveryAgent',
        default: null
    },

    deliveryType: {
        type: String,
        enum: ['agent', 'admin', null],
        default: null
    },
    rejectedAgents: [{                              // ✅ NEW
        type: mongoose.Schema.Types.ObjectId,
        ref: 'DeliveryAgent'
    }],

    agentAcceptedAt: { type: Date, default: null },
    pickedUpAt:      { type: Date, default: null },
    deliveredAt:     { type: Date, default: null },

    items: [{
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        // For variable products: quantity in kg (e.g. 1, 1.5, 2)
        // For fixed products:    quantity is always 1 (one pack/unit)
        quantity: Number,

        price: Number,

        // Snapshot of weightType at time of order so history stays accurate
        // even if vendor later changes the product type
        weightType: {
            type: String,
            enum: ['variable', 'fixed'],
            default: 'variable'
        },

        // For fixed products — snapshot of fixedWeight at time of order
        // so order receipts always show the correct weight/piece info
        fixedWeight: {
            minWeight: Number,
            maxWeight: Number,
            pieces:    Number
        }
    }],

    itemsTotal: {
        type: Number,
        default: 0
    },

    packagingCharge: {
        type: Number,
        default: 0
    },

    deliveryCharges: {
        type: Number,
        default: 20
    },

    totalAmount: Number,

    deliveryAddress: {
        phoneNumber: { type: String, trim: true },
        street:      { type: String, trim: true },
        area:        { type: String, trim: true, required: true },
        city:        { type: String, trim: true },
        pincode:     { type: String, trim: true }
    },

    status: {
        type: String,
        enum: ['placed', 'preparing', 'out for delivery', 'delivered', 'cancelled'],
        default: 'placed'
    },

    settlementStatus: {
        type: String,
        enum: ["pending", "paid"],
        default: "pending"
    },
    // in Order schema, alongside settlementStatus
    agentSettlementStatus: {
        type: String,
        enum: ["pending", "paid"],
        default: "pending"
    },

    estimatedDeliveryTime: Number

}, { timestamps: true })



const Order = mongoose.model("Order", schema)
module.exports = Order