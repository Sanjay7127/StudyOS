# StudyOS Production Setup Guide

Complete guide for deploying StudyOS to production.

---

## Prerequisites

- Node.js 20+
- npm
- Git
- Vercel CLI (`npm i -g vercel`)
- Supabase account
- OpenAI API key (or alternative AI provider)

---

## Step 1: Create Supabase Project

### 1.1 Create Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Configure:
   - **Name**: `studyos` (or your preferred name)
   - **Database Password**: Generate a strong password (save it!)
   - **Region**: Choose nearest to your users
4. Click "Create new project"
5. Wait ~2 minutes for provisioning

### 1.2 Get API Credentials

1. Go to **Settings** → **API**
2. Copy these values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **Publishable Key**: `sb_publishable_...` (for browser/client)
   - **Secret Key**: `sb_secret_...` (for server-side only)

### 1.3 Enable Required Extensions

1. Go to **Database** → **Extensions**
2. Enable:
   - `uuid-ossp`
   - `vector` (for pgvector)

### 1.4 Run Database Migrations

1. Go to **SQL Editor**
2. Run each file in order:
   ```
   supabase/schema.sql
   supabase/schema-rag.sql
   supabase/schema-learning.sql
   supabase/schema-agents.sql
   ```

### 1.5 Verify Tables

Run this query to verify:
```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

Expected: 15+ tables including `profiles`, `study_materials`, `document_chunks`, etc.

---

## Step 2: Get AI Provider API Key

Choose at least one:

### OpenAI (Recommended)
1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create new secret key
3. Copy the key (starts with `sk-`)

### Anthropic (Alternative)
1. Go to [Anthropic Console](https://console.anthropic.com/)
2. Create API key
3. Copy the key (starts with `sk-ant-`)

### Google AI (Alternative)
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create API key
3. Copy the key

---

## Step 3: Configure Vercel

### 3.1 Login to Vercel

```bash
vercel login
```

### 3.2 Link Project (if not already)

```bash
vercel link
```

### 3.3 Add Environment Variables

```bash
# Required: Supabase
vercel env add NEXT_PUBLIC_SUPABASE_URL
# Enter value when prompted, select: Production, Preview, Development

vercel env add NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
# Enter value when prompted, select: Production, Preview, Development

# Required: AI Provider (at least one)
vercel env add OPENAI_API_KEY
# Enter value when prompted, select: Production, Preview, Development

# Optional but recommended
vercel env add NEXT_PUBLIC_APP_URL
# Value: https://your-domain.vercel.app (or custom domain)
# Select: Production only
```

### 3.4 Verify Configuration

```bash
vercel env ls
```

Should show at least 3 variables.

---

## Step 4: Deploy

### Option A: Automated Script

```bash
./scripts/deploy.sh
```

### Option B: Manual

```bash
# Build locally first to catch errors
npm run build

# Deploy to production
vercel --prod
```

---

## Step 5: Verify Deployment

### 5.1 Test Health Endpoint

```bash
curl https://your-app.vercel.app/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "services": {
    "database": { "status": "ok" },
    "ai": { "status": "ok" },
    "storage": { "status": "ok" }
  }
}
```

### 5.2 Test Application

1. Open the deployment URL
2. Create an account
3. Upload a test document
4. Ask a question in the chat
5. Verify flashcards generate

---

## Step 6: Configure Custom Domain (Optional)

1. Go to Vercel Dashboard → Your Project → Settings → Domains
2. Add your domain
3. Configure DNS as instructed
4. Update `NEXT_PUBLIC_APP_URL` in Vercel

---

## Troubleshooting

### "Supabase client error"
- Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are correct
- Check Supabase project is not paused

### "AI provider error"
- Verify API key is valid
- Check API key has sufficient credits
- Verify `AI_PROVIDER` matches the key you're using

### "RLS policy error"
- Ensure all schema files were run
- Check user is authenticated before accessing data

### Build fails with "vector" error
- Enable `vector` extension in Supabase

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key (starts with `sb_publishable_`) |
| `SUPABASE_SECRET_KEY` | No | Supabase secret key for server-side (starts with `sb_secret_`) |
| `OPENAI_API_KEY` | Yes* | OpenAI API key |
| `ANTHROPIC_API_KEY` | Alt | Anthropic API key |
| `GOOGLE_AI_API_KEY` | Alt | Google AI key |
| `AI_PROVIDER` | No | Default: openai |
| `AI_MODEL` | No | Default: gpt-4o-mini |
| `LOG_LEVEL` | No | Default: info |
| `NEXT_PUBLIC_APP_URL` | No | App URL for OAuth |

*At least one AI provider key required.

---

## Support

- GitHub Issues: https://github.com/Sanjay7127/StudyOS/issues
- Documentation: https://github.com/Sanjay7127/StudyOS#readme
