# cloud-learning-notification-service

Independent NestJS microservice responsible for managing in-app notifications in the Cloud Learning SaaS project.

## Responsibilities

- Owns the `notifications` collection in the shared MongoDB Atlas database.
- Exposes internal HTTP endpoints authenticated by a shared secret (`x-service-auth-secret`).
- Provides a public `/health` endpoint for container readiness checks.
- **Not exposed publicly** in Docker Compose or AWS EC2; only reachable on the internal Docker network by `backend`.

## Environment Variables

Copy `.env.example` to `.env` and fill in values:

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port inside container/local process | `5001` |
| `NODE_ENV` | Runtime mode (`development`, `production`, `test`) | `development` |
| `MONGODB_URI` | Shared MongoDB Atlas connection string (same as Main Backend) | Required |
| `SERVICE_AUTH_SECRET` | Shared secret validated on `x-service-auth-secret` header | Required |

## Local Development

```bash
npm install
cp .env.example .env
# Edit .env with your MongoDB Atlas URI and SERVICE_AUTH_SECRET
npm run start:dev
```

## API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Health check & MongoDB connection state |
| `POST` | `/api/notifications` | Service Secret | Create a notification |
| `GET` | `/api/notifications` | Service Secret | List notifications (paginated & filterable) |
| `GET` | `/api/notifications/:id` | Service Secret | Get notification by ID |
| `PATCH` | `/api/notifications/:id/read` | Service Secret | Mark notification as read |
| `DELETE` | `/api/notifications/:id` | Service Secret | Delete notification |

## Testing & Verification

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

## Docker Build (Standalone)

```bash
docker build -t cloud-learning-notification-service .
```

## Upload to GitHub

Create an empty repository named `cloud-learning-notification-service` in GitHub first, then run:

```bash
cd notification-service

git init
git add .
git commit -m "Initial commit: notification microservice"
git branch -M main
git remote add origin <GITHUB_REPOSITORY_URL>
git push -u origin main
```
