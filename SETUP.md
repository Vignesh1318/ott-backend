## OTT Backend – Setup Guide

This project is a simple Netflix-style OTT backend built with Node.js and Express.

### 1. Requirements

- Node.js (LTS recommended)
- npm

### 2. Install dependencies

From the `ott-backend` folder:

```bash
npm install
```

### 3. Configure environment (optional)

Create a `.env` file in the project root if you want to override defaults:

```bash
PORT=4000
```

If `.env` is not provided, the server defaults to port `4000`.

### 4. Run the backend

Development (with reload via nodemon):

```bash
npm run dev
```

Production-style:

```bash
npm start
```

The API will be available at:

- Base URL: `http://localhost:4000`
- API root: `http://localhost:4000/api`

### 5. Quick test (health check)

Use curl or a browser:

```bash
curl http://localhost:4000/api/health
```

Expected response:

```json
{ "status": "ok", "service": "ott-backend" }
```

### 6. Seed user for frontend testing

You can start using the backend immediately with a built-in demo user:

- **email**: `demo@example.com`
- **password**: `password`
- **token**: `demo-token-u1`

Use the token in the `Authorization` header:

```http
Authorization: Bearer demo-token-u1
```

### 7. Core flows for the frontend

- **Auth**
  - `POST /api/auth/login`
  - `POST /api/auth/register`
  - `GET /api/auth/me`

- **Profiles**
  - `GET /api/profiles`
  - `POST /api/profiles`

- **Home / rails**
  - `GET /api/home?profileId=<profileId>`

- **Content & search**
  - `GET /api/content`
  - `GET /api/content/:id`
  - `GET /api/search?query=<text>&category=<optional>`

- **My List & Continue Watching**
  - `GET /api/profiles/:profileId/list`
  - `POST /api/profiles/:profileId/list`
  - `POST /api/profiles/:profileId/progress`
  - `GET /api/profiles/:profileId/continue-watching`

Use `http://localhost:4000/api/...` as the base URL in your frontend.

