# Finance Dashboard UI

A responsive finance dashboard built with React, TypeScript, and Vite. It uses mock data, frontend-only role switching, local storage persistence, and custom SVG/CSS charts so it stays simple to run and easy to deploy.

## Tech Stack

- React
- TypeScript
- Vite
- Plain CSS

## Features

- Dashboard overview with total balance, income, and expenses
- Time-based balance trend visualization
- Category-based expense breakdown
- Transaction list with search, filter, and sorting
- Frontend-only role simulation for `Viewer` and `Admin`
- Admin transaction form for adding demo entries
- Insights section for highest spending category, monthly comparison, and savings observation
- Responsive layout for desktop, tablet, and mobile
- Empty-state handling when filters return no results
- Local storage persistence for role and transactions

## Getting Started

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deployment

This project is easy to deploy on Vercel or Netlify.

- Build command: `npm run build`
- Output directory: `dist`

## Approach

- Kept dependencies minimal for simpler setup and deployment
- Used mock transaction data to focus on frontend behavior and UX
- Stored transactions and selected role in local storage to preserve the demo across reloads
- Simulated role-based UI by restricting the add-transaction form to the `Admin` role
- Built simple chart components directly with SVG and CSS to avoid extra charting libraries
