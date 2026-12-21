# Mood Board

A full-stack web application that allows users to discover artworks from the Art Institute of Chicago collection, save them to personal mood boards, and manage their saved pins.

## Live Application

- **Frontend:** [https://mood-board-theta.vercel.app](https://mood-board-theta.vercel.app)
- **Backend API:** [https://mood-board-api-b538.onrender.com](https://mood-board-api-b538.onrender.com)
- **API Documentation:** [https://mood-board-api-b538.onrender.com/docs](https://mood-board-api-b538.onrender.com/docs)
- **GitHub Repository:** [https://github.com/pradnyakapse1234-collab/Mood--Board](https://github.com/pradnyakapse1234-collab/Mood--Board)

## Technology Stack

**Frontend**

- React, TypeScript and Vite
- Tailwind CSS
- React Router
- Context API for authentication and notifications

**Backend**

- Python and FastAPI
- SQLAlchemy
- JWT authentication
- Password hashing
- HTTPX for external API requests

**Database and Deployment**

- PostgreSQL hosted on Supabase
- Render for backend hosting
- Vercel for frontend hosting
- Art Institute of Chicago public API for artwork search

## Features

- User registration, login and logout.
- Secure password hashing and JWT-based authentication.
- Protected frontend routes and backend endpoints.
- Create, view, update and delete personal boards.
- Search artworks from the Art Institute of Chicago collection.
- Save artworks as pins to boards.
- Add and edit pin notes and remove saved pins.
- Paginated artwork search.
- Loading, empty and error states.
- Responsive user interface.
- Backend image proxy to load artwork images reliably.

## Architecture

The React frontend communicates with the FastAPI backend through REST API requests.

The backend handles authentication, validation, authorization and database operations using SQLAlchemy and PostgreSQL hosted on Supabase.

Artwork searches are performed by the backend through the Art Institute of Chicago API. The backend returns the required artwork information to the frontend. Artwork images are served through a backend proxy.

The frontend is deployed on Vercel, while the backend is deployed on Render.

## Database Design

The application uses three main relational entities:

- **Users:** Stores user accounts and hashed passwords.
- **Boards:** Stores boards associated with individual users.
- **Pins:** Stores saved artwork details and notes associated with boards.

Foreign keys maintain relationships between users, boards and pins. Board ownership is checked before allowing access or modifications.

## API Endpoints

| Method | Endpoint             | Purpose                                      |
| ------ | -------------------- | -------------------------------------------- |
| POST   | `/auth/register`     | Register a user                              |
| POST   | `/auth/login`        | Authenticate a user                          |
| GET    | `/auth/me`           | Get current user details                     |
| GET    | `/boards`            | List user's boards                           |
| POST   | `/boards`            | Create a board                               |
| GET    | `/boards/{id}`       | Get board details                            |
| PUT    | `/boards/{id}`       | Update a board                               |
| DELETE | `/boards/{id}`       | Delete a board                               |
| POST   | `/boards/{id}/pins`  | Save artwork to a board                      |
| PATCH  | `/pins/{id}`         | Update a pin note                            |
| DELETE | `/pins/{id}`         | Remove a pin                                 |
| GET    | `/search`            | Search artworks                              |
| GET    | `/images/{image_id}` | Retrieve artwork image through backend proxy |

Interactive API documentation is available at `/docs`.

## Local Setup

### Prerequisites

- Python 3.11 or later
- Node.js and npm
- PostgreSQL database

### 1. Clone the repository

```
git clone https://github.com/pradnyakapse1234-collab/Mood--Board.git
cd Mood--Board
```

### 2. Backend setup

```
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` as a reference. Configure the database URL, JWT secret, JWT algorithm, token expiry and frontend URL.

Run database migrations:

```
alembic upgrade head
```

Start the backend:

```
uvicorn app.main:app --reload
```

Backend runs locally at `http://127.0.0.1:8000`.

### 3. Frontend setup

Open another terminal:

```
cd frontend
npm install
```

Create a `.env` file using `.env.example` and configure:

```
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```
npm run dev
```

Frontend runs locally at `http://localhost:5173`.

## Environment Variables

Configure the following variables in the appropriate environment files:

**Backend**

- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `JWT_ALGORITHM`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `FRONTEND_URL`

**Frontend**

- `VITE_API_BASE_URL`

Never commit actual `.env` files, passwords, database credentials or signing secrets.

## Key Decisions and Trade-offs

- Used FastAPI and PostgreSQL to provide a structured REST backend and relational data storage.
- Used JWT authentication to protect user-specific resources.
- Used SQLAlchemy and database migrations to manage database operations and schema changes.
- Integrated the Art Institute of Chicago API through the backend rather than calling it directly from the browser.
- Added a backend image proxy to handle external image access restrictions.
- Used Vercel and Render for straightforward deployment within free-tier hosting limits.

## Future Improvements

- Add automated end-to-end testing.
- Improve image caching and performance.
- Add optional public read-only board sharing.
- Add pin filtering, tagging and reordering.
- Improve monitoring and error reporting.

## AI Tools Disclosure

AI tools, including ChatGPT and Antigravity, were used as development assistance during the project for guidance, code generation, debugging, troubleshooting and deployment support. The implementation was reviewed and tested during development. The developer is responsible for understanding and explaining the submitted code.

## Deployment Notes

The frontend is hosted on Vercel, the backend on Render and the PostgreSQL database on Supabase. The Render free-tier service may take time to wake up after a period of inactivity.