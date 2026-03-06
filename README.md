# Pak Land Model School - Secure Admin Portal

## Setup
1. Install Node.js 18+.
2. In this folder, run: `npm install`
3. Copy `.env.example` to `.env`
4. Change `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` in `.env`
5. Start server: `npm start`
6. Open: `http://localhost:3000`

## Admin Access
- Login URL: `http://localhost:3000/admin-login`
- After login, dashboard URL: `http://localhost:3000/admin`

## Security Features
- Password stored as bcrypt hash in SQLite database
- JWT auth via `HttpOnly` cookie
- Login rate limit (anti brute-force)
- Helmet security headers

## Data
- Database file: `data/school.db`
- Admissions are stored in SQLite and visible in admin dashboard

## Troubleshooting
- If you see `Cannot GET /admin-login`, you are likely running a different server or wrong folder.
- Run from this exact folder: `C:\Users\MD PCT\Desktop\Pak land`
- Restart server:
  1. Stop old process using port 3000
  2. Run `npm start`
  3. Open `http://localhost:3000/admin-login`
