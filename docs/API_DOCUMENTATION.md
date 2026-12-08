# API Documentation

**Base URL:** `http://localhost:5000/api/v1`

## Response Envelope

All API endpoints return a consistent JSON structure:

### Success

```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {}
}
```

### Error

```json
{
  "success": false,
  "message": "Route not found: GET /api/v1/unknown"
}
```

In non-production environments, error responses also include a `stack` property for debugging.

## Endpoints

### Health Check

- **Method:** `GET`
- **Path:** `/api/v1/health`
- **Description:** Verifies that the Express API server is running and responsive.

#### Example Response (`200 OK`)

```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {
    "status": "ok",
    "service": "electrical-ecommerce-backend",
    "environment": "development",
    "timestamp": "2026-12-08T09:52:00.000Z",
    "uptime": 12.345
  }
}
```
