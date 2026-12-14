# CodeAlpha_URLShortener

A clean, object-oriented **URL Shortener** built with **Node.js**, **Express**, **TypeScript (ESM)**, and **SQLite**, featuring an interactive bilingual (**FR / EN**) web interface, custom aliases, click tracking, and automatic database schema validation.

Developed as **Task 1** of the **CodeAlpha Backend Development Internship**.

---

## Features

- **URL Shortening (`POST /api/shorten`)**: Converts long `http://` or `https://` URLs into compact, URL-safe 6-character codes using `node:crypto` (`base64url`).
- **Custom Aliases**: Optionally specify a custom short code (`customCode`), with conflict detection.
- **Fast Redirection (`GET /:shortCode`)**: Redirects visitors (`302 Found`) to the original URL while incrementing the click counter in real time.
- **Recent Links API (`GET /api/urls`)**: Returns the latest shortened URLs along with their click counts and creation timestamps.
- **Self-Healing SQLite Schema**: On startup, `Database.init()` inspects the existing table via `PRAGMA table_info(urls)` and automatically recreates it if the schema is missing or outdated.
- **Built-in Web Interface (`public/index.html`)**:
  - One-click **Copy to Clipboard**
  - Live **Recent Links** table with click counts
  - Instant **FR / EN** language toggle

---

## Architecture & Project Structure

The backend follows a clean **Object-Oriented (OOP)** separation of concerns inspired by MVC/MTV patterns:

```text
CodeAlpha_URLShortener/
├── public/
│   └── index.html              # Lightweight frontend (HTML/CSS/JS + FR/EN toggle)
├── src/
│   ├── db/
│   │   └── Database.ts         # SQLite connection, schema verification/reset & prepared queries
│   ├── views/
│   │   └── ShortenerView.ts    # Request validation, code generation, click tracking & responses
│   ├── Router.ts               # Express Router mapping endpoints to ShortenerView methods
│   ├── app.ts                  # App class: initializes DB, middlewares, static files & routes
│   └── index.ts                # Application entry point
├── package.json
├── tsconfig.json
└── urls.db                     # Auto-generated SQLite database (ignored in Git)
```

### Layer Breakdown
1. **`App` (`src/app.ts`)**: Bootstraps the `Database` instance (`db.init()`), registers `express.json()` and `express.static('public')`, and mounts the router.
2. **`Router` (`src/Router.ts`)**: Pure routing layer binding HTTP verbs and paths to `ShortenerView` handlers.
3. **`ShortenerView` (`src/views/ShortenerView.ts`)**: Validates incoming URLs against a strict HTTP/HTTPS pattern and `URL` parser, generates collision-free short codes, and handles HTTP status codes (`201`, `302`, `400`, `404`, `409`).
4. **`Database` (`src/db/Database.ts`)**: Encapsulates `better-sqlite3` using parameterized queries (`?`) to prevent SQL injection.

---

## Tech Stack

- **Runtime**: Node.js (ES Modules / `"type": "module"`)
- **Language**: TypeScript (`strict: true`, `module: "NodeNext"`)
- **Framework**: Express.js
- **Database**: SQLite (`better-sqlite3`)
- **Dev Runner**: `tsx`

---

## Getting Started

### Prerequisites
- **Node.js** v18+ (v20+ recommended)
- **npm**

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/ghost-yoshi/CodeAlpha_URLShortener.git
cd CodeAlpha_URLShortener

# 2. Install dependencies
npm install
```

### Running the Application

```bash
# Development mode (auto-reloads on file changes)
npm run dev

# Production build & start
npm run build
npm start
```

Once started, the server runs at **`http://localhost:3000`** (or the port defined in `process.env.PORT`).

- **Web UI**: Open `http://localhost:3000/` in your browser.
- **API Base URL**: `http://localhost:3000`

---

## API Reference

### 1. Create a Short URL
**`POST /api/shorten`**

#### Request Body
```json
{
  "url": "https://www.codealpha.tech",
  "customCode": "codealpha"
}
```
*(Note: `customCode` is optional. If omitted, a unique 6-character code is generated automatically.)*

#### Example (`curl`)
```bash
curl -i -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.codealpha.tech"}'
```
#### Responses
- **`201 Created`**
  ```json
  {
    "shortCode": "uEXuGw",
    "shortUrl": "http://localhost:3000/uEXuGw",
    "originalUrl": "[https://www.codealpha.tech](https://www.codealpha.tech)"
  }
  ```
- **`400 Bad Request`**: Missing or invalid `http`/`https` URL.
- **`409 Conflict`**: Provided `customCode` is already in use.

---

### 2. List Recent Shortened URLs
**`GET /api/urls`**

#### Example (`curl`)
```bash
curl -i http://localhost:3000/api/urls
```

#### Response (`200 OK`)
```json
[
  {
    "id": 1,
    "short_code": "uEXuGw",
    "original_url": "[https://www.codealpha.tech](https://www.codealpha.tech)",
    "clicks": 3,
    "created_at": "2026-12-14 01:25:00"
  }
]
```

---

### 3. Redirect to Original URL
**`GET /:shortCode`**

#### Example (`curl`)
```bash
curl -i http://localhost:3000/uEXuGw
```

#### Responses
- **`302 Found`**: Redirects to `original_url` via the `Location` header and increments `clicks` by `1`.
- **`400 Bad Request`**: Invalid route parameter.
- **`404 Not Found`**: Short code does not exist in the database.

---

## Database Schema

Table: **`urls`**

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique row identifier |
| `short_code` | `TEXT` | `UNIQUE NOT NULL` | Generated or custom short code |
| `original_url` | `TEXT` | `NOT NULL` | Target HTTP/HTTPS URL |
| `clicks` | `INTEGER` | `DEFAULT 0` | Total redirection count |
| `created_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Creation timestamp (UTC) |

---

## Recommended `.gitignore`

Make sure your repository excludes generated and local files:

```gitignore
node_modules/
dist/
urls.db
.env
```

---

## Internship Context

Built as part of the **CodeAlpha Backend Development Internship** — *Task 1: Simple URL Shortener*.