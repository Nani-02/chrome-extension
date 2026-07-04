# TrackWise – AI-Powered Chrome Extension for Time Tracking & Productivity Analytics

TrackWise is a production-ready, full-stack, secure, and modern Chrome Extension monorepo designed to track active browser usage time, classify visited domains dynamically into productivity levels, cache data locally for offline usage, and sync securely with a Node.js/Express backend. Users can access a sleek, glassmorphic React dashboard featuring premium animations and detailed Recharts visualizations.

This project is structured as a portfolio-grade application and is ready for submission as a **CODTECH Software Engineering Internship Task**.

---

## 🚀 Key Features

### 1. Chrome Extension (Manifest V3)
*   **Active Tab & Focus Tracking**: Resiliently tracks browser tab switches and window focus toggles using standard `chrome.tabs` and `chrome.windows` APIs.
*   **Resilient Service Worker State**: State tracking variables are persisted directly inside `chrome.storage.local` to prevent memory loss when Chrome sleeps the service worker.
*   **Idle Lock Detection**: Automatically detects user inactivity via `chrome.idle` (using a 60s threshold) and pauses the active tracking session to ensure high-fidelity time reporting.
*   **Offline Queue Caching**: Stores logs inside local storage when backend connection is absent and queues them for automated bulk upload.
*   **Periodic Syncing**: Employs `chrome.alarms` executing every 60 seconds to securely sync activities to the backend server.
*   **Browser Notifications**: Alerts users when they breach daily unproductive site limits or need to take a break.

### 2. Analytics Dashboard (Vite, React, Tailwind CSS, Framer Motion)
*   **Premium Glassmorphic Design**: Frosted glass panel overlays, vibrant purple and green neon gradient accents, responsive sidebar layout, and beautiful light/dark mode toggles.
*   **Productivity Metrics Grid**: Visualizes daily stats like Today's Browsed Time, Productive time, Unproductive time, Productivity rating score, and the Top Visited website.
*   **Interactive Visualization Charts**:
    *   *Top 5 Sites (Bar Chart)*: Real-time time distribution for top web pages.
    *   *Category Distribution (Pie Chart)*: Shows productive vs. neutral vs. unproductive shares.
    *   *Productivity Trend (Area Chart)*: Line graph showing score adjustments over time.
    *   *Stacked Category Trends (Bar Chart)*: Compares daily category logs for the week.
*   **Flexible Category Settings**: Searchable website catalog table supporting custom domain category classification overrides (e.g. classifying a domain as productive or unproductive) and color customization.
*   **Report Exporters**: Convert and download logs to CSV or print clean physical reports / save PDF logs.

### 3. Backend REST Server (Node.js, Express, MongoDB Atlas)
*   **JSON Web Token (JWT) Security**: Encrypts and validates authentication tokens for all sync and report actions.
*   **Security Layers**: Installs Express `Helmet` header protections, strict CORS rule validations, and API request Rate-Limiters to block brute-force or injection vector attempts.
*   **Input Validations**: Applies `express-validator` to guarantee payload integrity.
*   **Aggregated Calculations**: MongoDB database query aggregations to compute productivity scores:
    $$\text{Score} = \left( \frac{\text{Productive Duration}}{\text{Total Duration}} \right) \times 100$$
    *Ratings*: Excellent (90-100), Very Good (75-89), Average (60-74), Needs Improvement (40-59), Poor (<40).

---

## 📁 Repository Structure
```
trackwise/
├── package.json          # Root Monorepo configuration
├── .env.example          # Template environment configurations
├── extension/            # Chrome Extension MV3
│   ├── manifest.json     # MV3 Config
│   ├── background.js     # Time tracker Service worker
│   ├── content.js        # Webpage injection script
│   ├── popup/            # Extension popup React source
│   │   ├── popup.html
│   │   ├── popup.tsx
│   │   └── popup.css
│   ├── options/          # Extension settings options React source
│   │   ├── options.html
│   │   └── options.tsx
│   └── vite.config.ts    # Extension builder configuration
├── client/               # React Web Dashboard App
│   ├── index.html
│   ├── src/
│   │   ├── components/
│   │   ├── context/      # Auth and Category context states
│   │   ├── pages/        # Dashboard, Reports, Settings
│   │   ├── services/     # Axios client configuration
│   │   └── utils/        # Date converters and exports
│   └── vite.config.ts    # Client builder configuration
└── server/               # Express.js API server
    ├── server.js         # Entrypoint script
    ├── config/           # Database and general configurations
    ├── controllers/      # Route logic aggregators
    ├── middleware/       # JWT Auth and rate limiters
    ├── models/           # Mongoose schemas
    └── routes/           # REST endpoints mapping
```

---

## 🛠️ Installation & Setup

### Prerequisites
*   Node.js (v16.0 or higher)
*   NPM (v8.0 or higher)
*   MongoDB Instance (Local database or Atlas Cluster)

### 1. Clone & Root Workspace Setup
In the root directory of the workspace, configure environment variables:
```bash
cd trackwise
cp .env.example .env
```
Install all root monorepo, client, server, and extension packages concurrently:
```bash
npm install
```

### 2. Running the Backend Server
1. Ensure your MongoDB daemon is running locally (`mongodb://localhost:27017/trackwise`) or paste your MongoDB Atlas Connection String into the `MONGODB_URI` environment variable inside `.env`.
2. Start the Express server:
```bash
npm run dev:server
```
The server will boot on port `5000` with the database connection active.

### 3. Running the Client Web Dashboard
1. Start the Vite React development server:
```bash
npm run dev:client
```
2. Open [http://localhost:3000](http://localhost:3000) in your web browser.
3. Register a new account, which logs you into the dashboard instantly.

### 4. Compiling and Loading the Chrome Extension
1. Bundle the extension's TypeScript files using Vite:
```bash
npm run build:extension
```
This compilation creates a `dist/` directory inside `trackwise/extension/dist/`.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the upper-right corner.
4. Click **Load unpacked** in the top-left and select the `trackwise/extension/dist/` directory.
5. Pin the TrackWise extension. Click the popup, input your credentials, and click **Authenticate**. The extension is now linked and tracking your active tabs in the background!

---

## 🔌 API Documentation

### 🔒 Authentication (`/api/auth`)
*   `POST /api/auth/register`
    *   *Payload*: `{ "name": "John Doe", "email": "john@example.com", "password": "securepassword" }`
    *   *Returns*: `{ "success": true, "token": "JWT_TOKEN", "user": { ... } }`
*   `POST /api/auth/login`
    *   *Payload*: `{ "email": "john@example.com", "password": "securepassword" }`
    *   *Returns*: Auth token and client details.
*   `GET /api/auth/profile` (Private)
    *   *Returns*: Current user's profile and threshold settings.

### ⏱️ Time Tracking (`/api/activity`)
*   `POST /api/activity/sync` (Private)
    *   *Payload*: `{ "activities": [ { "website": "GitHub", "domain": "github.com", "category": "productive", "startTime": "2026-07-03T10:00:00Z", "endTime": "2026-07-03T10:10:00Z", "duration": 600, "date": "2026-07-03" } ] }`
*   `GET /api/activity` (Private)
    *   *Query Options*: `search`, `category`, `startDate`, `endDate`, `page`, `limit`
*   `DELETE /api/activity/:id` (Private)

### 📊 Productivity Reports (`/api/reports`)
*   `GET /api/reports/dashboard` (Private)
    *   *Returns*: Combined aggregated metrics for top stats, category pie charts, and top 5 websites today.
*   `GET /api/reports/daily` (Private)
*   `GET /api/reports/weekly` (Private)
*   `GET /api/reports/monthly` (Private)

### 🏷️ Category Overrides (`/api/categories`)
*   `GET /api/categories` (Private)
    *   *Returns*: Merged lists of system default and custom domain categorization classifications.
*   `POST /api/categories` (Private)
    *   *Payload*: `{ "domain": "leetcode.com", "type": "productive", "name": "Algorithms practice", "color": "#10b981" }`
*   `PUT /api/categories/:id` (Private)
*   `DELETE /api/categories/:id` (Private)
