# API Reference

All API endpoints require authentication via Supabase session cookie.

## Common Response Formats

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": { ... }
  }
}
```

### Error Codes
- `VALIDATION_ERROR` - Invalid input
- `UNAUTHORIZED` - Authentication required
- `FORBIDDEN` - Access denied
- `NOT_FOUND` - Resource not found
- `RATE_LIMITED` - Too many requests
- `INTERNAL_ERROR` - Server error

---

## Chat API

### POST /api/chat

Send a message and get AI response.

**Request Body:**
```json
{
  "message": "Explain photosynthesis",
  "materialId": "uuid",
  "sessionId": "uuid (optional)",
  "explanationMode": "standard | simple | exam_focused",
  "stream": false
}
```

**Response:**
```json
{
  "sessionId": "uuid",
  "answer": "Photosynthesis is...",
  "citations": [
    {
      "content": "Source text...",
      "chunkId": "uuid",
      "relevanceScore": 0.95
    }
  ],
  "confidenceScore": 0.87,
  "followUpQuestions": ["..."],
  "tokensUsed": { "prompt": 500, "completion": 200 }
}
```

### GET /api/chat

Get chat sessions or history.

**Query Parameters:**
- `sessionId` - Get specific session with messages
- `materialId` - List sessions for a material

### DELETE /api/chat

Delete a chat session.

**Query Parameters:**
- `sessionId` (required) - Session to delete

---

## Upload API

### POST /api/upload

Upload a file or URL.

**File Upload (multipart/form-data):**
- `file` - File (PDF, DOCX, TXT)
- `title` - Optional title

**URL Upload (application/json):**
```json
{
  "url": "https://example.com/article",
  "title": "Optional title"
}
```

**Response:**
```json
{
  "success": true,
  "materialId": "uuid",
  "message": "Processing started",
  "type": "pdf"
}
```

### GET /api/upload

Check processing status.

**Query Parameters:**
- `materialId` (required)

**Response:**
```json
{
  "materialId": "uuid",
  "status": "ready",
  "title": "Document Title",
  "wordCount": 5000,
  "chunks": {
    "total": 25,
    "completed": 25,
    "progress": 100
  }
}
```

---

## Materials API

### GET /api/materials

List materials or get specific one.

**Query Parameters:**
- `id` - Get specific material (optional)

### PATCH /api/materials

Update material title.

**Request Body:**
```json
{
  "id": "uuid",
  "title": "New Title"
}
```

### DELETE /api/materials

Delete material and all associated data.

**Query Parameters:**
- `id` (required)

---

## Learning Analytics API

### GET /api/learning/analytics

Get analytics data.

**Query Parameters:**
- `type` - `summary`, `streak`, or `sessions`
- `days` - Number of days (1-365, default 7)
- `limit` - For sessions (1-100, default 10)
- `endDate` - End date (YYYY-MM-DD)

### POST /api/learning/analytics

Track study activity.

**Request Body:**
```json
{
  "action": "start | end | track",
  "sessionId": "uuid (for end)",
  "activityType": "quiz | flashcard | chat | reading",
  "materialId": "uuid (optional)",
  "durationSeconds": 300,
  "metadata": {}
}
```

---

## Flashcards API

### GET /api/learning/flashcards

Get due flashcards or stats.

**Query Parameters:**
- `stats` - `true` for statistics
- `deckId` - Filter by deck
- `limit` - Number of cards (1-100)

### POST /api/learning/flashcards

Submit review result.

**Request Body:**
```json
{
  "cardId": "uuid",
  "quality": 4
}
```

Quality scale (SM-2):
- 0: Complete failure
- 1: Incorrect but remembered
- 2: Incorrect, easy to recall
- 3: Correct with difficulty
- 4: Correct with hesitation
- 5: Perfect response

---

## Knowledge Graph API

### GET /api/learning/graph

Get knowledge graph.

**Query Parameters:**
- `materialId` - Filter by material

### POST /api/learning/graph

Generate knowledge graph.

**Request Body:**
```json
{
  "materialId": "uuid"
}
```

### PATCH /api/learning/graph

Update node mastery.

**Request Body:**
```json
{
  "nodeId": "uuid",
  "masteryLevel": 0.8
}
```

---

## Study Planner API

### GET /api/learning/planner

Get study plan.

**Query Parameters:**
- `type` - `tasks`, `preferences`, or `weekly`
- `date` - Date (YYYY-MM-DD)

### POST /api/learning/planner

Generate study tasks.

**Request Body:**
```json
{
  "date": "2024-01-15",
  "materialIds": ["uuid"]
}
```

### PATCH /api/learning/planner

Update task or preferences.

**Request Body (task):**
```json
{
  "taskId": "uuid",
  "status": "completed"
}
```

**Request Body (preferences):**
```json
{
  "preferences": {
    "availableHoursPerDay": 2,
    "preferredStudyTimes": ["morning", "evening"],
    "examDate": "2024-03-01"
  }
}
```

---

## Recommendations API

### GET /api/learning/recommendations

Get recommendations or readiness.

**Query Parameters:**
- `type` - `recommendations` or `readiness`
- `limit` - Number (1-20)

### POST /api/learning/recommendations

Refresh recommendations.

### PATCH /api/learning/recommendations

Mark as acted.

**Request Body:**
```json
{
  "recommendationId": "uuid"
}
```

---

## Weaknesses API

### GET /api/learning/weaknesses

Get weaknesses or report.

**Query Parameters:**
- `report` - `true` for full report
- `materialId` - Filter by material
- `resolved` - Include resolved

### POST /api/learning/weaknesses

Detect weaknesses.

**Request Body:**
```json
{
  "quizAttemptId": "uuid"
}
```

### PATCH /api/learning/weaknesses

Resolve weakness.

**Request Body:**
```json
{
  "weaknessId": "uuid"
}
```

---

## Health API

### GET /api/health

System health check.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z",
  "version": "1.0.0",
  "uptime": 3600,
  "services": {
    "database": { "status": "ok", "latencyMs": 5 },
    "ai": { "status": "ok", "provider": "openai" },
    "storage": { "status": "ok" }
  }
}
```

---

## Rate Limits

| Endpoint Category | Limit | Window |
|-------------------|-------|--------|
| Standard API | 100 | 1 minute |
| Auth endpoints | 10 | 1 minute |
| AI endpoints | 20 | 1 minute |
| Upload | 10 | 1 minute |
| Chat | 30 | 1 minute |

Rate limit headers:
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`
