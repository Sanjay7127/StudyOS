# Deployment Guide

## Deployment Options

| Platform | Best For | Pros | Cons |
|----------|----------|------|------|
| Vercel | Production | Zero-config, auto-scaling | Vendor lock-in |
| Docker | Self-hosted | Full control | More maintenance |
| Railway/Render | Balance | Easy deployment | Limited customization |

---

## Vercel Deployment (Recommended)

### Prerequisites

1. Vercel account
2. GitHub/GitLab repository
3. Supabase project
4. AI API keys

### Steps

1. **Import Project**
   ```bash
   # Install Vercel CLI
   npm i -g vercel

   # Login and link project
   vercel login
   vercel link
   ```

2. **Configure Environment Variables**

   Add via Vercel Dashboard → Settings → Environment Variables:

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   OPENAI_API_KEY=sk-...
   AI_PROVIDER=openai
   AI_MODEL=gpt-4o-mini
   LOG_LEVEL=info
   ```

3. **Deploy**
   ```bash
   vercel --prod
   ```

### Vercel Configuration

`vercel.json`:
```json
{
  "framework": "nextjs",
  "regions": ["iad1"],
  "functions": {
    "src/app/api/**/*.ts": {
      "maxDuration": 60
    }
  }
}
```

### Custom Domain

1. Go to Vercel Dashboard → Domains
2. Add your domain
3. Update DNS records as instructed

---

## Docker Deployment

### Prerequisites

1. Docker installed
2. Server with 2GB+ RAM
3. Domain with SSL (recommended)

### Build Image

```bash
# Build production image
docker build -t studyos:latest .

# Test locally
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_SUPABASE_URL=... \
  -e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=... \
  -e OPENAI_API_KEY=... \
  studyos:latest
```

### Docker Compose

`docker-compose.yml`:
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
      - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    restart: unless-stopped
```

### Production Setup

1. **Create `.env` file**
   ```bash
   cp .env.example .env
   # Edit with production values
   ```

2. **Start services**
   ```bash
   docker-compose up -d
   ```

3. **Set up reverse proxy (nginx)**
   ```nginx
   server {
       listen 443 ssl http2;
       server_name studyos.example.com;

       ssl_certificate /etc/letsencrypt/live/.../fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/.../privkey.pem;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

---

## Supabase Setup

### New Project

1. Create project at [supabase.com](https://supabase.com)
2. Note down:
   - Project URL
   - Publishable key (starts with `sb_publishable_`)
   - Secret key (for server-side operations, starts with `sb_secret_`)

### Database Migration

```bash
# Install Supabase CLI
npm i -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

### Enable pgvector

```sql
-- Run in Supabase SQL editor
CREATE EXTENSION IF NOT EXISTS vector;
```

### Row-Level Security

Ensure RLS is enabled on all tables:

```sql
ALTER TABLE study_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users access own materials"
ON study_materials FOR ALL
USING (auth.uid() = user_id);
```

---

## Environment Configuration

### Required Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (starts with `sb_publishable_`) |
| `SUPABASE_SECRET_KEY` | Supabase secret key (server-side only, starts with `sb_secret_`) |

### AI Provider (at least one required)

| Variable | Provider |
|----------|----------|
| `OPENAI_API_KEY` | OpenAI |
| `ANTHROPIC_API_KEY` | Anthropic |
| `GOOGLE_AI_API_KEY` | Google AI |
| `OLLAMA_BASE_URL` | Ollama (local) |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `AI_PROVIDER` | openai | Primary AI provider |
| `AI_MODEL` | gpt-4o-mini | Chat model |
| `AI_EMBEDDING_MODEL` | text-embedding-3-small | Embedding model |
| `LOG_LEVEL` | info | Logging level |
| `NODE_ENV` | development | Environment |

---

## CI/CD

### GitHub Actions

`.github/workflows/ci.yml`:
```yaml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm test
      - run: npm run build
        env:
          NEXT_PUBLIC_SUPABASE_URL: https://placeholder.supabase.co
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: placeholder
```

### Automatic Deployment

Vercel auto-deploys on push to main. Configure in project settings.

---

## Monitoring

### Health Check

```bash
curl https://your-app.com/api/health
```

Response:
```json
{
  "status": "healthy",
  "services": {
    "database": { "status": "ok" },
    "ai": { "status": "ok" }
  }
}
```

### Logging

Production logs are JSON-formatted for aggregation:

```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "level": "error",
  "message": "API error",
  "service": "studyos",
  "context": { "route": "chat", "userId": "..." }
}
```

### Metrics to Monitor

- Response times (P50, P95, P99)
- Error rates
- AI token usage
- Database connections
- Memory usage

---

## Scaling

### Vercel

Scales automatically. Configure:
- Function timeout (max 60s)
- Memory allocation
- Region selection

### Docker

Horizontal scaling with load balancer:

```yaml
services:
  app:
    deploy:
      replicas: 3

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
```

### Database

Supabase scales automatically. For high traffic:
- Enable connection pooling
- Add read replicas
- Optimize indexes

---

## Troubleshooting

### Build Failures

```bash
# Clear cache
rm -rf .next node_modules
npm install
npm run build
```

### Environment Issues

```bash
# Verify variables
node -e "console.log(process.env.NEXT_PUBLIC_SUPABASE_URL)"
```

### Database Connection

```bash
# Test connection
npx supabase db test
```

### Common Issues

1. **Missing env vars**: Check all required variables are set
2. **Build timeout**: Increase function timeout in vercel.json
3. **Memory issues**: Increase memory allocation
4. **SSL errors**: Ensure valid certificates
