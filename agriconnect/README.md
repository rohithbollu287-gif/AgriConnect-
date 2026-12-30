# 🌱 AgriConnect — Farm-to-Doorstep Marketplace

**AgriConnect** is a responsive, multi-role web application that connects local Indian farmers directly with consumers — eliminating middlemen, improving farmer earnings, and giving families transparent access to freshly harvested produce.

Built with clean, dependency-free **HTML5, CSS3, and Vanilla JavaScript** with persistent client-side state (`localStorage`), interactive search and category filtering, a slide-out shopping cart, and dedicated **Customer** and **Farmer** portals.

---

## Live Demo

> Replace the link below after enabling **GitHub Pages** (`Settings → Pages → Branch: main → / (root)`):
>
> **Live Site:** `https://<your-username>.github.io/agriconnect/`

---

## Demo Credentials

Both portals include a one-click **Fill Demo** button on the login screen, or you can enter these credentials manually:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `demo@example.com` | `demo1234` |
| **Farmer** | `farmer@demo.com` | `farm1234` |

You can also register a brand-new Customer or Farmer account directly in the app — new accounts are stored in `localStorage`.

---

## Key Features

### Storefront
- **Live Search & Category Filtering**: Filter produce in real time by name, farm, or category (`Vegetables`, `Fruits`, `Grains & Pulses`, `Dairy & Eggs`, `Herbs & Spices`, `Dry Fruits`, `Honey & Jams`).
- **Slide-Out Shopping Cart**: Add items, adjust quantities, view live subtotals, and place orders with empty-cart and authentication guards.
- **Synced Wishlist**: Bookmark produce with `♡`/`♥` on any product card and manage saved items from the Customer Dashboard.
- **Partner Farmer Showcase & Testimonials**: Highlights verified farms, origin locations, and customer reviews.

### Customer Dashboard
- **Overview & Dynamic Stats**: Tracks total orders, total spend, and wishlist count with a time-of-day greeting.
- **Order History & Management**: Filter orders by status (`Delivered`, `In Transit`, `Pending`, `Cancelled`), reorder past purchases in one click, or cancel pending orders.
- **Profile & Account Settings**: Update personal details and validate password changes.

### Farmer Dashboard
- **Publish New Listings**: Add new produce with price, unit, stock, category, and optional photo upload — published items immediately appear in **My Listings** and the live **Storefront**.
- **Inventory & Order Fulfillment**: Pause/activate product listings, monitor low-stock alerts, filter incoming orders, and advance orders through `Pending → In Transit → Delivered`.
- **Earnings Analytics**: Interactive 7-day earnings bar chart and payout history table.

### UX, Accessibility & Responsiveness
- **Mobile-First Navigation**: Dedicated slide-out mobile drawer for both the storefront and dashboards on screens `≤ 768px`, plus horizontally scrollable tables.
- **Keyboard & Security Hygiene**: Semantic `<button>` controls, `:focus-visible` states, `Escape`-key dismissal for modals/drawers, and HTML escaping for dynamic content.

---

## Tech Stack

- **Markup:** Semantic HTML5
- **Styling:** Custom CSS3 (CSS Variables, Grid, Flexbox, responsive media queries, `Cormorant Garamond` & `Outfit` Google Fonts)
- **Logic:** Modular Vanilla JavaScript (`ES6+`, `IntersectionObserver`, `FileReader`, `localStorage`)

---

## Project Structure

```text
agriconnect/
├── index.html          # Main entry point (Storefront, Auth, Customer & Farmer Dashboards)
├── css/
│   └── styles.css      # Design tokens, layouts, components, and mobile responsiveness
├── js/
│   ├── data.js         # Initial seed catalog, orders, and earnings data
│   └── app.js          # Routing, state persistence, filtering, cart, and dashboard logic
├── LICENSE             # MIT License
└── README.md           # Project documentation
```

---

## Getting Started

No build step or package manager is required.

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/agriconnect.git
   cd agriconnect
   ```
2. **Run locally**
   - Open `index.html` directly in your browser, **or**
   - Start a lightweight local server:
     ```bash
     python3 -m http.server 8000
     ```
     Then visit `http://localhost:8000`.

---

## Deploying to GitHub Pages

1. Push the repository to GitHub.
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. Your site will be live within a minute at `https://<your-username>.github.io/agriconnect/`.

---

## Screenshots

> Add 2–3 screenshots inside an `assets/screenshots/` folder and link them here:
>
> - `assets/screenshots/landing-page.png` — Storefront & seasonal catalog
> - `assets/screenshots/customer-dashboard.png` — Customer orders & wishlist
> - `assets/screenshots/farmer-dashboard.png` — Farmer listings & earnings chart

---

## Future Roadmap

- [ ] Backend REST API (Node.js / Express or FastAPI) with PostgreSQL / MongoDB
- [ ] Real authentication (JWT / OAuth 2.0) and password hashing
- [ ] Payment gateway integration (Razorpay / UPI)
- [ ] Cloud image hosting (Cloudinary / AWS S3) for farmer product uploads
- [ ] Real-time order tracking and SMS/email notifications

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
