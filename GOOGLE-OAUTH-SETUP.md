# Google OAuth Setup for StudyOS

Complete guide to configure Google OAuth authentication.

---

## Prerequisites

- Supabase project created
- Google Cloud account
- StudyOS codebase ready

---

## Quick Reference

| Setting | Development | Production |
|---------|-------------|------------|
| Site URL | `http://localhost:3000` | `https://your-domain.vercel.app` |
| Authorized Origins | `http://localhost:3000` | `https://your-domain.vercel.app` |
| Redirect URI | `https://<project>.supabase.co/auth/v1/callback` | Same |

---

## Part 1: Get Your Supabase Callback URL

1. **Open:** https://supabase.com/dashboard
2. **Select:** Your project
3. **Navigate:** Authentication → Providers → Google
4. **Copy:** The Callback URL shown (format: `https://xxxxx.supabase.co/auth/v1/callback`)

Save this URL - you'll need it for Google Cloud setup.

---

## Part 2: Create Google OAuth Credentials

### Step 2.1: Open Google Cloud Console

1. **Open:** https://console.cloud.google.com/apis/credentials
2. **Select or create** a project (e.g., "StudyOS")

### Step 2.2: Configure OAuth Consent Screen (if not done)

1. **Navigate:** APIs & Services → OAuth consent screen
2. **Select:** External
3. **Fill in:**
   - App name: `StudyOS`
   - User support email: Your email
   - Developer contact email: Your email
4. **Add scopes:**
   - `./auth/userinfo.email`
   - `./auth/userinfo.profile`
   - `openid`
5. **Add test users:** Your email (for development)
6. **Save**

### Step 2.3: Create OAuth Client ID

1. **Navigate:** APIs & Services → Credentials
2. **Click:** `+ CREATE CREDENTIALS` → `OAuth client ID`
3. **Configure:**

| Field | Value |
|-------|-------|
| Application type | Web application |
| Name | `StudyOS Web Client` |
| Authorized JavaScript origins | `http://localhost:3000` |
| Authorized redirect URIs | `https://<your-project>.supabase.co/auth/v1/callback` |

4. **Click:** Create
5. **Copy:** Client ID and Client Secret

---

## Part 3: Configure Supabase

### Step 3.1: Add Google Credentials

1. **Open:** https://supabase.com/dashboard
2. **Navigate:** Authentication → Providers → Google
3. **Toggle:** Enable
4. **Paste:**
   - Client ID (from Google)
   - Client Secret (from Google)
5. **Save**

### Step 3.2: Configure URLs

1. **Navigate:** Authentication → URL Configuration
2. **Set:**

| Field | Value |
|-------|-------|
| Site URL | `http://localhost:3000` |
| Redirect URLs | `http://localhost:3000/**` |

3. **Save**

---

## Part 4: Verify Configuration

### Test Locally

```bash
npm run dev
```

1. Open http://localhost:3000/login
2. Click Google button
3. Complete Google sign-in
4. Verify redirect to /dashboard

### Verification Checklist

| Test | Expected Result |
|------|-----------------|
| Click Google Sign In | Redirects to Google |
| Complete Google login | Redirects to /dashboard |
| Refresh page | Session persists |
| Click Sign Out | Returns to home |
| Visit /dashboard logged out | Redirects to /login |

---

## Production Setup

When deploying to production:

### 1. Update Google Cloud Console

Add production origin and redirect:
- Authorized JavaScript origins: `https://your-domain.vercel.app`
- Authorized redirect URIs: Keep existing Supabase callback URL

### 2. Update Supabase URL Configuration

1. **Navigate:** Authentication → URL Configuration
2. **Update Site URL:** `https://your-domain.vercel.app`
3. **Add Redirect URL:** `https://your-domain.vercel.app/**`

### 3. Publish OAuth Consent Screen

1. **Navigate:** Google Cloud Console → OAuth consent screen
2. **Click:** Publish App (removes test user restriction)

---

## Troubleshooting

### "redirect_uri_mismatch"

**Cause:** Redirect URI in Google doesn't match Supabase callback.

**Fix:**
1. Open Google Cloud Console → Credentials
2. Edit OAuth client
3. Verify Authorized redirect URIs includes exactly:
   ```
   https://<your-project>.supabase.co/auth/v1/callback
   ```
4. Wait 5 minutes for propagation

### "Access blocked: This app's request is invalid"

**Cause:** OAuth consent screen not configured or in testing mode.

**Fix:**
1. Open Google Cloud Console → OAuth consent screen
2. Add your email to Test users
3. Or publish app for production

### "User Not Created in Database"

**Cause:** Missing database trigger.

**Fix:** Run this SQL in Supabase SQL Editor:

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
  INSERT INTO learning_progress (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

### Session Not Persisting

**Cause:** Cookie or middleware issue.

**Fix:**
1. Clear browser cookies
2. Check middleware is running (see server logs)
3. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct

### Redirect Loop

**Cause:** Middleware incorrectly configured.

**Fix:** Ensure `/auth/callback` is NOT in protected routes.

---

## Security Notes

1. **Client Secret** is stored in Supabase, never exposed to browser
2. **PKCE** (Proof Key for Code Exchange) prevents authorization code interception
3. **Redirect validation** prevents open redirect attacks
4. **Session cookies** are httpOnly and secure

---

## Related Files

| File | Purpose |
|------|---------|
| `src/lib/auth/index.ts` | OAuth sign-in function |
| `src/app/auth/callback/route.ts` | Callback handler |
| `src/app/login/page.tsx` | Login page with Google button |
| `AUTH-FLOW.md` | Full authentication architecture |

---

## Support

- [Supabase Auth Docs](https://supabase.com/docs/guides/auth)
- [Google OAuth Docs](https://developers.google.com/identity/protocols/oauth2)
