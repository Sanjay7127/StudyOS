#!/bin/bash

# StudyOS Production Deployment Script
# Run this script after configuring environment variables

set -e

echo "=== StudyOS Production Deployment ==="
echo ""

# Check for required environment variables
check_env() {
    if [ -z "${!1}" ]; then
        echo "Error: $1 is not set"
        return 1
    fi
    echo "✓ $1 is configured"
    return 0
}

echo "Step 1: Checking environment variables..."
MISSING=0

check_env "NEXT_PUBLIC_SUPABASE_URL" || MISSING=1
check_env "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" || MISSING=1

# Check for at least one AI provider
if [ -z "$OPENAI_API_KEY" ] && [ -z "$ANTHROPIC_API_KEY" ] && [ -z "$GOOGLE_AI_API_KEY" ]; then
    echo "Error: At least one AI provider API key is required"
    echo "Set one of: OPENAI_API_KEY, ANTHROPIC_API_KEY, or GOOGLE_AI_API_KEY"
    MISSING=1
else
    [ -n "$OPENAI_API_KEY" ] && echo "✓ OPENAI_API_KEY is configured"
    [ -n "$ANTHROPIC_API_KEY" ] && echo "✓ ANTHROPIC_API_KEY is configured"
    [ -n "$GOOGLE_AI_API_KEY" ] && echo "✓ GOOGLE_AI_API_KEY is configured"
fi

if [ $MISSING -eq 1 ]; then
    echo ""
    echo "Please set the missing environment variables and try again."
    exit 1
fi

echo ""
echo "Step 2: Running pre-deployment checks..."
npm run lint || { echo "Lint failed"; exit 1; }
npm run type-check || { echo "Type check failed"; exit 1; }
npm run test:run || { echo "Tests failed"; exit 1; }
npm run build || { echo "Build failed"; exit 1; }

echo ""
echo "Step 3: Deploying to Vercel..."
vercel --prod --yes

echo ""
echo "Step 4: Verifying deployment..."
DEPLOY_URL=$(vercel ls --json 2>/dev/null | jq -r '.[0].url' 2>/dev/null)

if [ -n "$DEPLOY_URL" ]; then
    echo "Deployment URL: https://$DEPLOY_URL"

    # Test health endpoint
    echo "Testing health endpoint..."
    curl -s "https://$DEPLOY_URL/api/health" | jq .
fi

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Next steps:"
echo "1. Verify the application at the deployment URL"
echo "2. Test authentication"
echo "3. Test document upload"
echo "4. Configure custom domain (optional)"
