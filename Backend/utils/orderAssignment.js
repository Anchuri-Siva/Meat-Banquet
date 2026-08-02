const Order = require('../models/Order')
const DeliveryAgent = require('../models/DeliveryAgent')
const sendPushNotification = require('./sendPushNotification')

const notifyAgent = async (io, agent, order) => {
    io.to(agent._id.toString()).emit("orderAssigned", order)

    if (agent.fcmToken) {
        try {
            await sendPushNotification({
                title: "📦 New Delivery Offer!",
                body: `Pick up order from ${order.vendorId?.shopName || "vendor"}`,
                tokens: [agent.fcmToken]
            })
        } catch (err) {
            console.log("Agent push notification failed:", err.message)
        }
    }
}

// Offers ONE order to the best idle agent, excluding anyone who already rejected
// this specific order. Does NOT change order.status — it stays "placed" until
// the agent actually accepts. Returns the offered agent, or null if none free.
async function offerOrderToAgent(orderId, io) {
    const order = await Order.findById(orderId)
        .populate("userId", "name")
        .populate("vendorId", "shopName shopAddress phoneNumber")
        .populate("items.productId", "name")

    if (!order) return null
    if (order.status !== "placed") return null
    if (order.deliveryAgent) return null
    if (order.deliveryType) return null

    const agent = await DeliveryAgent.findOneAndUpdate(
        {
            isActive: true,
            verificationStatus: 'verified',
            status: 'idle',
            currentOrder: null,               // ✅ NEW — belt-and-suspenders, never offer to a busy agent
            _id: { $nin: order.rejectedAgents || [] }
        },
        {
            status: 'assigned',
            currentOrder: orderId              // ✅ set atomically in the same update
        },
        { new: true, sort: { totalDeliveries: 1 } }
    )

    if (!agent) return null

    order.deliveryAgent = agent._id
    await order.save()

    await notifyAgent(io, agent, order)
    io.to("admin").emit("orderUpdated", order)
    io.to(order.vendorId._id.toString()).emit("orderUpdated", order)

    return agent
}

// Called whenever an agent frees up (login, delivered, toggle-online, or after a
// reject elsewhere). Sweeps oldest orders that never got an offer and tries again.
async function sweepUnofferedOrders(io) {
    const waitingOrders = await Order.find({
        status: "placed",
        deliveryAgent: null,
        deliveryType: null
    }).sort({ createdAt: 1 })

    for (const order of waitingOrders) {
        const agent = await offerOrderToAgent(order._id, io)
        if (!agent) break
    }
}

module.exports = { offerOrderToAgent, sweepUnofferedOrders }