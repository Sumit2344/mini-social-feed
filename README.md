# Social Feed App

A full-stack social post application built with React, Node.js, Express, and MongoDB.

## Features

- Email/password signup and login
- JWT authentication
- Text and image posts
- Public feed with pagination
- Likes and comments
- Responsive TaskPlanet-inspired interface

## Local setup

1. Start MongoDB locally or create a MongoDB Atlas cluster.
2. Copy `backend/.env.example` to `backend/.env`.
3. Install dependencies:
   ```bash
   npm run install:all
   ```
4. Start both apps:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173`.

## Production deployment

The app uses exactly two MongoDB collections: `users` and `posts`. Post images are stored in the post documents, and likes/comments are embedded in those documents.

1. Create a MongoDB Atlas cluster and database user. Copy the application connection string; set its database name to `social_feed`.
2. Deploy the repository's `render.yaml` Blueprint on Render. Set `MONGODB_URI` to the Atlas connection string and allow Render to generate `JWT_SECRET`. In Atlas Network Access, add an IP access rule that permits Render to connect; restrict it further if your hosting plan provides stable outbound IPs.
3. Deploy `frontend` as a Vercel project with the Root Directory set to `frontend`. Set `VITE_API_URL` to the public Render service URL (for example, `https://mini-social-feed-api.onrender.com`, without a trailing slash), then redeploy.
4. Set the Render service's `CLIENT_URL` to the deployed Vercel site origin (for example, `https://mini-social-feed.vercel.app`, without a trailing slash). Multiple comma-separated origins are supported.

The frontend builds with `npm run build` in `frontend`. The backend starts with `npm start` in `backend` and listens on Render's `PORT`. Never commit `.env` files or put database credentials in frontend environment variables. `.env.example` contains local-only placeholders.

## Repository structure

- `frontend/` — React + Vite client
- `backend/` — Express API and the `User` / `Post` Mongoose models
