# StudyOS Authentication Flow

Technical documentation of the authentication system architecture.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Client (Browser)                                │
├─────────────────────────────────────────────────────────────────────────────┤
│  Login Page          Register Page         Protected Pages                  │
│  /login              /register             /dashboard, /workspace, etc.     │
│       │                   │                        │                         │
│       ▼                   ▼                        ▼                         │
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                    useAuth Hook                                  │       │
│  │  - Manages session state                                         │       │
│  │  - Provides user object                                          │       │
│  │  - Handles signOut                                               │       │
│  └─────────────────────────────────────────────────────────────────┘       │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                 Supabase Browser Client                          │       │
│  │  src/lib/supabase/client.ts                                      │       │
│  │  - Singleton pattern                                              │       │
│  │  - Uses NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY                     │       │
│  └─────────────────────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Server (Next.js)                                │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                      Middleware                                   │       │
│  │  src/middleware.ts → src/lib/supabase/middleware.ts              │       │
│  │  - Runs on every request (except static files)                   │       │
│  │  - Refreshes session cookies                                      │       │
│  │  - Protects routes: /dashboard, /workspace, /history, /profile   │       │
│  │  - Redirects unauthenticated users to /login                     │       │
│  │  - Redirects authenticated users from /login, /register          │       │
│  └─────────────────────────────────────────────────────────────────┘       │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                 Auth Callback Route                               │       │
│  │  src/app/auth/callback/route.ts                                   │       │
│  │  - Handles OAuth redirects from Supabase                          │       │
│  │  - Exchanges code for session                                     │       │
│  │  - Validates redirect URLs (prevents open redirect)               │       │
│  │  - Redirects to original destination or /dashboard                │       │
│  └─────────────────────────────────────────────────────────────────┘       │
│       │                                                                      │
│       ▼                                                                      │
│  ┌─────────────────────────────────────────────────────────────────┐       │
│  │                 Supabase Server Client                            │       │
│  │  src/lib/supabase/server.ts                                       │       │
│  │  - Creates per-request client                                     │       │
│  │  - Handles cookie get/set                                         │       │
│  └─────────────────────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Supabase                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│  Auth Service                    Database                                    │
│  - Email/Password auth          - profiles table                             │
│  - OAuth (Google, GitHub)       - learning_progress table                    │
│  - Session management           - Trigger: on_auth_user_created              │
│  - PKCE flow                    - RLS policies                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Authentication Methods

### 1. Email/Password

**Sign Up:**
```
User → /register → signUpWithEmail() → Supabase Auth
                                            │
                                            ▼
                              Email confirmation sent (if enabled)
                                            │
                                            ▼
                              on_auth_user_created trigger
                                            │
                                            ▼
                              Creates profile + learning_progress
```

**Sign In:**
```
User → /login → signInWithPassword() → Supabase Auth
                                            │
                                            ▼
                              Session created (cookies set)
                                            │
                                            ▼
                              Redirect to /dashboard (or original destination)
```

### 2. OAuth (Google/GitHub)

```
User → /login → Click Google/GitHub button
                        │
                        ▼
              signInWithOAuth(provider, redirectTo)
                        │
                        ▼
              Redirect to provider's consent screen
                        │
                        ▼
              User authenticates with provider
                        │
                        ▼
              Provider redirects to Supabase callback
                        │
                        ▼
              Supabase redirects to /auth/callback?code=xxx&redirect=/dashboard
                        │
                        ▼
              exchangeCodeForSession(code)
                        │
                        ▼
              on_auth_user_created trigger (if new user)
                        │
                        ▼
              Redirect to original destination
```

---

## File Reference

| File | Purpose |
|------|---------|
| `src/lib/auth/index.ts` | Auth functions (signIn, signUp, signOut, OAuth) |
| `src/lib/supabase/client.ts` | Browser-side Supabase client |
| `src/lib/supabase/server.ts` | Server-side Supabase client |
| `src/lib/supabase/middleware.ts` | Session refresh and route protection |
| `src/middleware.ts` | Next.js middleware entry point |
| `src/app/auth/callback/route.ts` | OAuth callback handler |
| `src/app/login/page.tsx` | Login page UI |
| `src/app/register/page.tsx` | Registration page UI |
| `src/hooks/use-auth.ts` | React hook for auth state |
| `supabase/schema.sql` | Database schema with triggers |

---

## Protected Routes

Defined in `src/lib/supabase/middleware.ts`:

```typescript
const protectedRoutes = ["/dashboard", "/workspace", "/history", "/profile"];
```

Unauthenticated users are redirected to `/login?redirect=/original-path`.

---

## Session Management

### Cookie-based Sessions

- Sessions are stored in httpOnly cookies
- Middleware refreshes session on every request
- PKCE flow ensures security for OAuth

### Session Refresh

The middleware (`src/lib/supabase/middleware.ts`) calls `supabase.auth.getUser()` on every request, which:
1. Validates the current session
2. Refreshes tokens if needed
3. Updates cookies with new tokens

---

## Security Features

### 1. Open Redirect Prevention

Both callback route and login page validate redirect URLs:

```typescript
function getSafeRedirect(redirectParam: string | null): string {
  const defaultRedirect = "/dashboard";
  if (!redirectParam) return defaultRedirect;

  const isRelative = redirectParam.startsWith("/") && !redirectParam.startsWith("//");
  const hasProtocol = redirectParam.includes(":");

  return isRelative && !hasProtocol ? redirectParam : defaultRedirect;
}
```

### 2. PKCE Flow

Supabase uses PKCE (Proof Key for Code Exchange) for OAuth flows, preventing authorization code interception attacks.

### 3. Row Level Security

All database tables have RLS enabled. Users can only access their own data:

```sql
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);
```

### 4. HTTP-Only Cookies

Session tokens are stored in httpOnly cookies, preventing XSS attacks from accessing tokens.

---

## Database Triggers

### Profile Creation on Signup

When a new user signs up (email or OAuth), a database trigger creates their profile:

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture')
  );

  INSERT INTO learning_progress (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

This handles:
- Email signup: Uses `full_name` from registration form
- OAuth signup: Uses `name` or `full_name` from provider
- Avatar: Uses `avatar_url` or `picture` from OAuth provider

---

## Error Handling

### Auth Errors

Auth errors are passed via query parameter to the login page:

```
/login?error=auth_error
```

The login page displays a generic "Authentication failed. Please try again." message.

### Session Errors

If session refresh fails in middleware, the user is redirected to login.

---

## Testing Authentication

### Manual Test Flow

1. **Unauthenticated Access:**
   - Visit `/dashboard` → Should redirect to `/login?redirect=/dashboard`

2. **Login:**
   - Click Google button → Should redirect to Google consent
   - After consent → Should redirect to `/dashboard`

3. **Session Persistence:**
   - Refresh page → Should remain logged in

4. **Logout:**
   - Click logout → Should redirect to home page
   - Visit `/dashboard` → Should redirect to `/login`

5. **Protected Routes:**
   - All routes in `protectedRoutes` should redirect when not authenticated

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Public API key |
| `NEXT_PUBLIC_APP_URL` | No | App URL for OAuth callbacks |

OAuth credentials (Client ID, Client Secret) are stored in Supabase Dashboard, not in environment variables.
