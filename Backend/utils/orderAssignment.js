const Order = require('../models/Order')
const DeliveryAgent = require('../models/DeliveryAgent')
const sendPushNotification = require('./sendPushNotification')

const notifyAgent = async (io, agent, order) => {
    io.to(agent._id.toString()).emit("orderAssigned", order)

    if (agent.fcmToken) {
        try {
            await sendPushNotification({
                title: "📦 New Delivery Assigned!",
                body: `Pick up order from ${order.vendorId?.shopName || "vendor"}`,
                tokens: [agent.fcmToken]
            })
        } catch (err) {
            console.log("Agent push notification failed:", err.message)
        }
    }
}

// Tries to assign ONE specific order to whichever idle agent is free right now.
// Returns the assigned agent, or null if nobody was available.
async function tryAssignOrder(orderId, io) {
    const order = await Order.findById(orderId)
        .populate("userId", "name")
        .populate("vendorId", "shopName shopAddress phoneNumber")
        .populate("items.productId", "name")

    if (!order) return null
    if (order.deliveryAgent) return null          // already assigned
    if (order.status !== "preparing") return null // only assign orders ready for delivery
    if (order.deliveryType === "admin") return null // admin already claimed self-delivery

    // Atomic grab — avoids two orders racing for the same agent
    const agent = await DeliveryAgent.findOneAndUpdate(
        { isActive: true, verificationStatus: 'verified', status: 'idle' },
        { status: 'assigned' },
        { new: true, sort: { totalDeliveries: 1 } }
    )

    if (!agent) return null

    order.deliveryAgent = agent._id
    order.deliveryType = "agent"
    order.status = "out for delivery"
    await order.save()

    agent.currentOrder = order._id
    await agent.save()

    await notifyAgent(io, agent, order)
    io.to("admin").emit("orderUpdated", order)
    io.to(order.vendorId._id.toString()).emit("orderUpdated", order)

    return agent
}

// Called whenever an agent becomes idle — sweeps oldest waiting orders first.
async function assignPendingOrdersToIdleAgents(io) {
    const pendingOrders = await Order.find({
        status: "preparing",
        deliveryAgent: null,
        deliveryType: null
    }).sort({ createdAt: 1 })

    for (const order of pendingOrders) {
        const agent = await tryAssignOrder(order._id, io)
        if (!agent) break   // no more idle agents left, stop trying
    }
}

module.exports = { tryAssignOrder, assignPendingOrdersToIdleAgents }