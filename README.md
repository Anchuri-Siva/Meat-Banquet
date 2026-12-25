# 🍗 Meat Banquet

**A hyperlocal meat marketplace connecting customers with trusted neighbourhood chicken and mutton vendors.**

Built independently, launched in production, and operated with real customers in Rajahmundry, Andhra Pradesh.

**300+ Completed Orders | 140 Registered Users | 8+ Months of Live Operations**

---

## 📖 About

Meat Banquet connects customers with neighbourhood meat shops through an online marketplace. Instead of operating a central warehouse, the platform brings local vendors online, displaying their products, prices, and real-time availability.

Customers can compare prices, select products from available vendors, and get their orders delivered.

The idea came from a simple observation: local meat shops often have good products but limited online presence. Customers lack an easy way to discover nearby vendors, compare prices, and order fresh meat online.

Meat Banquet aimed to solve this problem by providing vendors with online storefronts, order management dashboards, and delivery support in exchange for a small commission.

> **Project Status:** Officially launched on 19 April 2026 and operated until 17 December 2026. During its operation, the platform completed 300+ orders. Operations have concluded, and the codebase is archived as a record of the product and business journey.

## 📊 Project Highlights

| Metric | Achievement |
|---|---:|
| Completed Orders | 300+ |
| Registered Users | 140 |
| Recorded GMV | ₹1,17,025 |
| Average Order Value | ₹398 |
| Vendor Commission | 8% |
| Live Operations | April – December 2026 |
| Development | Independently built |

*Financial figures represent the last available dashboard snapshot of 294 orders, not necessarily the final 300+ orders. GMV represents total order value, not company revenue or profit.*

## 📸 Screenshots

### Customer Application

| Home Page | Product Page |
|---|---|
| <img src="https://github.com/user-attachments/assets/3487203e-531c-45b1-af7e-62764b1704a6" alt="Home Page" width="100%"> | <img src="https://github.com/user-attachments/assets/3bfbe69a-7211-4fd3-a25e-b920de8167ab" alt="Product Page" width="100%"> |

| Cart & Checkout | Order Tracking |
|---|---|
| <img src="https://github.com/user-attachments/assets/d627cdc6-ccb4-492f-b4f5-dc5089db7348" alt="Cart and Checkout" width="100%"> | <img src="https://github.com/user-attachments/assets/979624b7-cec8-4388-8473-032bdb15a05d" alt="Order Tracking" width="100%"> |

### Management Dashboards

| Vendor Dashboard | Admin Panel |
|---|---|
| <img src="https://github.com/user-attachments/assets/50f68c86-f987-4f64-b2be-c0325a95f614" alt="Vendor Dashboard" width="100%"> | <img src="https://github.com/user-attachments/assets/62735dde-ca13-4e4c-b6dc-24ccf7d41b74" alt="Admin Panel" width="100%"> |

### Delivery Management

<img src="https://github.com/user-attachments/assets/01595946-8dba-46ef-a405-3ecfa6deaaa9" alt="Delivery Agent Dashboard" width="100%">

## ✨ Features

### 🛒 Customer Application

- User registration and login using email and password.
- Google sign-in authentication.
- Forgot-password functionality with email OTP verification.
- Homepage displaying products with the lowest available prices.
- Daily market-price card showing current prices and changes from the previous day.
- Chicken and mutton product filters.
- Mutton market-price card.
- Product pages displaying currently active vendors.
- Automatic selection of the lowest-priced available vendor.
- Vendor storefronts with product listings and customer reviews.
- Shopping cart using React Context API.
- Cart validation and handling of vendor-selection edge cases.
- Buy Now, checkout, order history, and profile management.
- Order status tracking and order enquiry contact information.
- Navbar search and live cart count.
- Duplicate-order prevention.

### 🏪 Vendor Dashboard

- Vendor registration with image uploads using Cloudinary.
- Add, update, and manage products.
- Vendor-level duplicate-product prevention.
- Product availability management.
- Support for two product types:
  - **Fixed:** Products priced per piece or unit.
  - **Variable Weight:** Customers select weights within vendor-defined minimum and maximum limits, with piece counts.
- Real-time incoming order notifications using Socket.IO.
- Order status management.
- Order history and earnings overview.
- Responsive dashboard for mobile devices.

### 🛠️ Admin Panel

- Current orders and all-orders management.
- Real-time order notifications with sound alerts.
- Revenue, earnings, vendor settlements, and agent settlements.
- Vendor and customer management.
- Product and price management.
- Automatic product price updates based on market prices.
- Order reassignment to another vendor.
- Removal of unavailable items without cancelling the entire order.
- Approval workflow for new vendor and delivery-agent accounts.

### 🛵 Delivery Agent Panel

- Agent registration, login, and password recovery.
- Current delivery orders with customer and order details.
- Real-time notifications for new delivery assignments.
- Delivery order management and status updates.
- Separate dashboard for delivery operations.

### 🔐 Authentication & Security

- JWT-based authentication.
- Password hashing using bcrypt.
- Google OAuth authentication.
- Email OTP-based password recovery.
- Role-specific protected routes and authorization middleware.
- Separate access management for customers, vendors, administrators, and delivery agents.

### 🔔 Notifications & Real-Time Communication

- Socket.IO for real-time application notifications.
- Sound alerts for incoming orders.
- Firebase Cloud Messaging for browser push notifications, including supported background scenarios.
- Separate notification flows for vendors and delivery agents.

### ⚡ Performance Optimizations

- React Router loaders for data loading.
- Express compression middleware for smaller HTTP responses.
- Optimized vendor banner images.
- Lean and populated MongoDB queries.
- Improved frontend rendering and asset loading.

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, React Router DOM, Context API, Bootstrap, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt, Google OAuth, Email OTP |
| Real-Time Communication | Socket.IO |
| Push Notifications | Firebase Cloud Messaging |
| Media Management | Cloudinary |
| Frontend Hosting | Vercel |
| Backend Hosting | Render, later Railway |
| Development Tools | Git, GitHub, Thunder Client |
| Other Tools | Google Search Console |

## 🗄️ Database Design

The application uses MongoDB Atlas with Mongoose schemas to organize marketplace data.

**Core collections:**

| Collection | Responsibility |
|---|---|
| User | Customer accounts and profiles |
| Vendor | Vendor information and availability |
| Product | Product details, pricing, and stock |
| Order | Customer orders and order status |
| Admin | Administrative accounts |
| Agent | Delivery agent accounts |
| Review | Customer feedback and vendor ratings |

Mongoose models define the application data structures and manage relationships between marketplace entities.

## 🔄 Order Processing Workflow

The marketplace follows a vendor-based order processing workflow.

1. Customer selects products and places an order.
2. Backend validates the order details and vendor availability.
3. Order is associated with the selected vendor.
4. Vendor receives a real-time order notification.
5. Vendor accepts and processes the order.
6. Delivery management handles delivery assignment.
7. Delivery agent receives order details and updates delivery progress.
8. Customer can track the order status.
9. Admin monitors orders, revenue, and settlements.

The application uses REST APIs for order operations and Socket.IO for real-time communication.

## 🧠 Engineering Challenges & Solutions

| Challenge | Solution |
|---|---|
| Multiple vendors selling the same product | Implemented vendor-specific product listings and automatic lowest-price selection. |
| Variable-weight products | Introduced minimum and maximum weight constraints with dynamic pricing. |
| Real-time order notifications | Integrated Socket.IO for live order updates. |
| Missed orders when the browser was closed | Introduced Firebase Cloud Messaging for supported background push notifications. |
| Image management | Integrated Cloudinary for media storage and delivery. |
| Duplicate product entries | Implemented vendor-level duplicate-product validation. |
| Backend response performance | Improved database queries and introduced response compression. |
| Delivery management | Developed a separate delivery-agent dashboard and notification workflow. |
| Changing market prices | Implemented market-price-based product price updates. |

## 🏗️ System Architecture

The application follows a client-server architecture with REST APIs, WebSocket communication, and external cloud services.

```text
┌─────────────────────┐
│    React Frontend   │
│      (Vercel)       │
└──────────┬──────────┘
           │
           │ HTTP / REST API
           │
┌──────────▼──────────┐
│   Express + Node.js │
│     Backend API     │
└──────────┬──────────┘
           │
     ┌─────┼──────────────┐
     │     │              │
     ▼     ▼              ▼
 MongoDB Socket.IO    Cloudinary
 Atlas   Real-time     Media Storage
         Events
           │
           ▼
      Firebase
    Cloud Messaging
           │
           ▼
     Push Notifications
```

**Application Roles:**

- Customer
- Vendor
- Administrator
- Delivery Agent

Each role has its own protected routes and authorization middleware.

## 📁 Project Structure

The repository is organized into frontend and backend applications.

```text
meat-banquet/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── dashboards/
│   │   │   ├── vendor/
│   │   │   ├── admin/
│   │   │   └── agent/
│   │   ├── context/
│   │   └── App.jsx
│   │
│   └── package.json
│
└── backend/
    ├── models/
    ├── routes/
    ├── middleware/
    ├── server.js
    └── package.json
```

*This is a high-level representation. Refer to the actual repository for the complete directory structure.*

## 🚀 Getting Started

### Prerequisites

- Node.js 18 or later.
- MongoDB Atlas account and cluster.
- Cloudinary account.
- Firebase project for push notifications.
- Google OAuth credentials.
- Email service credentials for OTP functionality.

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/meat-banquet.git

cd meat-banquet
```

### 2. Backend Setup

```bash
cd backend

npm install
```

Create a `.env` file in the backend directory:

```env
PORT=5000

MONGO_URI=your_mongodb_atlas_connection_string

JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

EMAIL_USER=your_email
EMAIL_PASS=your_email_app_password

FIREBASE_SERVICE_ACCOUNT=your_firebase_credentials

CLIENT_URL=http://localhost:5173
```

Start the backend development server:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Create a `.env` file in the frontend directory:

```env
VITE_API_URL=http://localhost:5000

VITE_FIREBASE_API_KEY=your_firebase_key

VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

Start the frontend development server:

```bash
npm run dev
```

The application should now be available at:

```text
http://localhost:5173
```

**Security Notes:**

- Never commit `.env` files or production credentials.
- Add `.env` to `.gitignore`.
- Keep Firebase service account credentials private.
- Never expose database credentials, private keys, or API secrets through frontend environment variables.
- Vite variables prefixed with `VITE_` are exposed to client-side code and should contain only public configuration.

*Note: The archived application requires valid external service credentials and may need configuration adjustments to run in a fresh environment.*

## 💼 Business Model

Meat Banquet followed a hyperlocal marketplace model.

- **Vendor Commission:** Approximately 8% commission on completed orders.
- **Customer Delivery Charge:** Fixed delivery fee of ₹20 per order.
- **Vendor Pricing:** Vendors maintained control over their product prices and availability.
- **Packaging:** Packaging materials were supplied to vendors, with box costs tracked as an operating expense.
- **Delivery Agent Incentive:** The operational offer included ₹20 per delivery and a 4% commission component.

The platform connected customers with existing neighbourhood vendors rather than maintaining its own central inventory.

## 🗓️ Project Journey

| Date | Milestone |
|---|---|
| January 2026 | Started learning full-stack development and planning the project. |
| 5 March 2026 | Began backend development. |
| March – April 2026 | Built customer, vendor, and admin applications. |
| 7–10 April 2026 | Deployed the frontend, configured hosting, and connected the custom domain. |
| 16 April 2026 | Onboarded the first vendor. |
| 19 April 2026 | Official project launch. |
| 4 May 2026 | Received the first order after distributing 1,000 pamphlets. |
| June 2026 | Introduced daily market-price functionality and moved the backend to Railway. |
| July 2026 | Added mutton and developed the delivery-agent system. |
| 11 September 2026 | Completed 100 orders. |
| 11 October 2026 | Completed 200 orders. |
| 14 December 2026 | Crossed 300 completed orders. |
| 17 December 2026 | Concluded operations and archived the project. |

## 📚 Lessons Learned

Building and operating Meat Banquet provided practical experience beyond software development.

1. **Marketing matters as much as the product.** A working website does not automatically attract customers. The first order came after directly approaching potential customers and distributing 1,000 pamphlets.

2. **A startup is a team sport.** Managing engineering, operations, deliveries, customer support, and marketing independently is difficult to sustain.

3. **Delivery logistics can determine business viability.** The biggest operational constraint was not the software but the reliability and economics of last-mile delivery.

4. **Build a team before scaling.** Reliable operational support and complementary skills are essential for sustainable growth.

5. **Validate before investing heavily.** Testing customer demand before committing to extensive infrastructure and paperwork helps reduce unnecessary expenses.

6. **Plan financial runway.** A business needs a financial backup plan, particularly when the founder is managing operations independently.

7. **Automate repetitive operations.** A business that depends on the founder for every decision and task cannot scale efficiently.

## 🛑 Project Closure

Meat Banquet was operated as a solo-founder venture. Although the platform successfully completed 300+ orders, independently managing technology, vendor relationships, marketing, customer support, and delivery operations became difficult to sustain.

The experience highlighted the importance of building a reliable team, establishing sustainable delivery economics, and creating operational systems that do not depend entirely on the founder.

Operations officially concluded on 17 December 2026.

The project remains archived as a practical record of building, launching, and operating a technology-enabled local marketplace.

## 🔮 Future Improvements

Potential improvements identified during the project include:

- GPS-based distance calculation and dynamic delivery charges.
- Integration with third-party delivery management services.
- React Native mobile application.
- Online payment gateway integration.
- Vendor-managed delivery options.
- Improved vendor compliance and verification workflows.

These are proposed improvements and were not all implemented in the archived version.

## 🤝 Contributing

This repository is archived and primarily maintained as a portfolio and learning project.

Issues, suggestions, and discussions are welcome.

## 👤 Author

**Siva Anchuri**

- Email: anchurisiva255@gmail.com

---

*Built independently, operated with real customers, and shaped by real-world challenges. 🍗*
