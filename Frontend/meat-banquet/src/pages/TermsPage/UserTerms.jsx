import React from "react";
import "./UserTerms.css";

function UserTerms() {
  return (
    <div className="terms-container">
      <div className="terms-card">
        <h1 className="terms-title">
          MEAT BANQUET – Terms of Service (Customers)
        </h1>

        <p className="terms-updated">Last Updated: April 2026</p>

        <hr />

        {/* Section */}
        <section>
          <h2>1. Introduction</h2>
          <p>
            Welcome to Meat Banquet. By accessing or using our platform, you
            agree to be bound by these Terms of Service. Please read them
            carefully before placing any order.
          </p>
          <p>
            Meat Banquet is an online platform that connects customers with
            local meat vendors and facilitates last-mile delivery through
            independent delivery agents.
          </p>
        </section>

        <section>
          <h2>2. Role of the Platform</h2>
          <ul>
            <li>Acts solely as a <b>technology intermediary</b></li>
            <li>Does not sell, process, or inspect meat products</li>
            <li>Products handled by independent vendors</li>
            <li>Not responsible for quality, hygiene, or quantity</li>
          </ul>
        </section>

        <section>
          <h2>3. Eligibility</h2>
          <ul>
            <li>Must be at least 18 years old</li>
            <li>Legally capable of entering a contract under Indian law</li>
          </ul>
        </section>

        <section>
          <h2>4. Orders & Acceptance</h2>
          <ul>
            <li>Orders are requests, not confirmations</li>
            <li>Vendors may accept or reject orders</li>
            <li>No modification after preparation begins</li>
            <li>Platform not liable for vendor cancellations</li>
          </ul>
        </section>

        <section>
          <h2>5. Pricing & Charges</h2>
          <ul>
            <li>Product price set by vendor</li>
            <li>Delivery charges</li>
            <li>Packaging charges</li>
            <li>Platform service fee</li>
          </ul>
          <p>Prices may change without prior notice.</p>
        </section>

        <section>
          <h2>6. Delivery Terms</h2>
          <ul>
            <li>Delivery times are estimates</li>
            <li>Delays may occur due to external factors</li>
            <li>Risk transfers upon delivery</li>
            <li>Incorrect address = user responsibility</li>
          </ul>
        </section>

        <section>
          <h2>7. Product Responsibility</h2>
          <p>
            Vendors are solely responsible for quality, hygiene, and quantity.
          </p>
          <p>
            <b>
              Customers must inspect products at delivery. Complaints later may
              not be accepted.
            </b>
          </p>
        </section>

        <section>
          <h2>8. Cancellation Policy</h2>
          <ul>
            <li>No cancellation after preparation starts</li>
            <li>Before preparation: vendor decision</li>
            <li>No guarantee of cancellation</li>
          </ul>
        </section>

        <section>
          <h2>9. Return & Refund Policy</h2>
          <ul>
            <li>Fully dependent on vendor</li>
            <li>Vendor may replace or cancel order</li>
            <li>Platform does not process refunds</li>
            <li>Refunds (if approved) take 5–7 days</li>
          </ul>
        </section>

        <section>
          <h2>10. User Obligations</h2>
          <ul>
            <li>Provide correct address & contact details</li>
            <li>No fake or test orders</li>
            <li>No fraud or misuse</li>
            <li>Respect vendors & delivery agents</li>
          </ul>
        </section>

        <section>
          <h2>11. Privacy</h2>
          <p>We collect name, phone, email, and address.</p>
          <p>Used for order processing and communication.</p>
          <p>
            Data shared only with vendors & delivery agents. We do not sell user
            data.
          </p>
        </section>

        <section>
          <h2>12. Limitation of Liability</h2>
          <ul>
            <li>No liability for food quality issues</li>
            <li>No liability for vendor actions</li>
            <li>No liability for delivery delays</li>
            <li>Max liability = order value</li>
          </ul>
        </section>

        <section>
          <h2>13. Account Termination</h2>
          <ul>
            <li>Fraudulent activity</li>
            <li>Abusive behavior</li>
            <li>Repeated fake orders</li>
            <li>Violation of terms</li>
          </ul>
        </section>

        <section>
          <h2>14. Pilot Service Disclaimer</h2>
          <p>
            Meat Banquet is currently operating as a <b>pilot/beta service</b>.
            Features and policies may change.
          </p>
        </section>

        <section>
          <h2>15. Governing Law</h2>
          <p>
            Governed by laws of India. Jurisdiction: Andhra Pradesh courts.
          </p>
        </section>

        <section>
          <h2>16. Contact</h2>
          <p>Email: meatbaquet255@gmail.com</p>
        </section>
      </div>
    </div>
  );
}

export default UserTerms;