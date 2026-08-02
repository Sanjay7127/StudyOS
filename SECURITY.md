# Security

## Authentication

StudyOS uses Supabase Auth for authentication:

- **Email/Password**: Standard email authentication
- **OAuth**: Google, GitHub (configurable)
- **Session Management**: Secure HTTP-only cookies
- **Token Refresh**: Automatic session refresh

### Session Security

```typescript
// Server-side session validation
const supabase = await createClient();
const { data: { user }, error } = await supabase.auth.getUser();

if (error || !user) {
  return unauthorizedResponse();
}
```

## Authorization

### Row-Level Security (RLS)

All database tables have RLS policies:

```sql
-- Users can only access their own data
CREATE POLICY "Users access own data"
ON study_materials FOR ALL
USING (auth.uid() = user_id);
```

### API Route Protection

Every API route verifies user authentication:

```typescript
export async function GET(request: NextRequest) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return unauthorizedResponse();
  }

  // Verify resource ownership
  const material = await getMaterial(materialId);
  if (material.user_id !== user.id) {
    return forbiddenResponse();
  }
}
```

## Input Validation

### Zod Schema Validation

All API inputs validated with Zod:

```typescript
const schema = z.object({
  message: z.string().min(1).max(4000),
  materialId: z.string().uuid(),
});

const validation = await validateBody(request, schema);
if (!validation.success) {
  return validation.error;
}
```

### File Upload Validation

1. **MIME Type Check**: Validate Content-Type
2. **Magic Byte Validation**: Verify file signatures
3. **Size Limits**: 10MB maximum
4. **Filename Sanitization**: Remove special characters

```typescript
// Magic byte validation
const FILE_SIGNATURES = {
  'application/pdf': [[0x25, 0x50, 0x44, 0x46]], // %PDF
  'application/vnd.openxmlformats...': [[0x50, 0x4B, 0x03, 0x04]], // PK
};

const isValid = await validateFileSignature(file, expectedType);
```

## Rate Limiting

### Configuration

```typescript
const RATE_LIMITS = {
  api: { limit: 100, windowMs: 60000 },      // 100/min
  auth: { limit: 10, windowMs: 60000 },       // 10/min
  ai: { limit: 20, windowMs: 60000 },         // 20/min
  upload: { limit: 10, windowMs: 60000 },     // 10/min
  chat: { limit: 30, windowMs: 60000 },       // 30/min
};
```

### Implementation

In-memory rate limiter with automatic cleanup:

```typescript
const result = checkRateLimit(userId, RATE_LIMITS.chat);
if (!result.success) {
  return rateLimitedResponse(retryAfter);
}
```

### Response Headers

```
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 25
X-RateLimit-Reset: 1705312800
```

## Security Headers

### Configuration

Applied via `next.config.ts`:

```typescript
const headers = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-XSS-Protection', value: '1; mode=block' },
  { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
];
```

### Content Security Policy

```
default-src 'self';
script-src 'self' 'unsafe-inline' 'unsafe-eval';
style-src 'self' 'unsafe-inline';
img-src 'self' data: https:;
connect-src 'self' https://*.supabase.co https://api.openai.com;
```

## Data Protection

### Sensitive Data

- **API Keys**: Server-side only, never exposed to client
- **Passwords**: Handled entirely by Supabase Auth
- **Personal Data**: Encrypted at rest (Supabase)
- **Embeddings**: Stored securely in database

### Environment Variables

```env
# Never commit these to git
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
SUPABASE_SECRET_KEY=sb_secret_...  # Server-side only, NEVER expose

# Public keys (safe to expose in browser)
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

### Git Ignore

```gitignore
.env.local
.env.production
*.pem
*.key
```

## OWASP Protection

### Injection Prevention

- **SQL**: Parameterized queries via Supabase
- **XSS**: React auto-escaping + CSP
- **Command**: No shell execution

### CSRF Protection

- SameSite cookies
- Origin validation
- Supabase built-in protection

### Broken Access Control

- RLS on all tables
- Server-side ownership checks
- No client-side authorization

## Logging & Monitoring

### Security Logging

```typescript
// Log security events
logger.warn('Rate limit exceeded', { userId, endpoint });
logger.error('Auth failure', { ip, reason });
logger.info('File upload', { userId, fileType, size });
```

### Audit Trail

All data modifications logged:
- User actions
- Resource access
- Admin operations

## Incident Response

### Detection

1. Monitor rate limit triggers
2. Track auth failures
3. Alert on unusual patterns

### Response

1. Isolate affected resources
2. Revoke compromised tokens
3. Notify affected users
4. Document and analyze

## Security Checklist

- [ ] Environment variables secured
- [ ] RLS policies on all tables
- [ ] Input validation on all endpoints
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] File upload validation
- [ ] HTTPS enforced
- [ ] Dependencies updated
- [ ] Logging enabled
- [ ] Error messages sanitized

## Reporting Vulnerabilities

Report security issues to: security@your-org.com

Include:
- Description of vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (optional)

We respond within 48 hours and aim to resolve critical issues within 7 days.
