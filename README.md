# VIOC Leads

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000/` for lead intake. Admin users sign in at `/login` and view submissions at `/dashboard`.

The SQLite database is stored in `data/vioc_database.db` and should use persistent storage in production.

## Lead email configuration

Copy `.env.example` to `.env.local` for local development and set `ZOHO_SMTP_PASSWORD` to a rotated Zoho app password. The lead notification defaults to `leads@vioc.in` as the sender and `ivf.vslpages@gmail.com` as the recipient.

Set `ADMIN_SESSION_SECRET` to a random value of at least 32 characters. It signs the HTTP-only admin session cookie.

For Fly.io, configure the secret without committing it:

```powershell
fly secrets set ZOHO_SMTP_PASSWORD="your-rotated-app-password" -a viocleads
fly secrets set ADMIN_SESSION_SECRET="your-random-32-character-secret" -a viocleads
```
