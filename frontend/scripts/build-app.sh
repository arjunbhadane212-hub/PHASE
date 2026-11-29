#!/usr/bin/env bash
# Build the web bundle for the Android app and copy it into android/.
#   scripts/build-app.sh staging     -> Phase Dev  (staging Supabase)
#   scripts/build-app.sh production   -> Phase      (real Supabase)
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_NAME="${1:-}"
case "$ENV_NAME" in
  staging|production) ;;
  *) echo "Usage: scripts/build-app.sh staging|production"; exit 1 ;;
esac

ENV_FILE=".env.app.$ENV_NAME"
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE. Copy $ENV_FILE.example to $ENV_FILE and fill in the values."
  exit 1
fi

# Safety: a staging build must never point at the production database.
if [ "$ENV_NAME" = "staging" ] && [ -f .env.app.production ]; then
  STAGING_URL=$(grep '^REACT_APP_SUPABASE_URL=' "$ENV_FILE" | cut -d= -f2-)
  PROD_URL=$(grep '^REACT_APP_SUPABASE_URL=' .env.app.production | cut -d= -f2-)
  if [ -z "$STAGING_URL" ] || [ "$STAGING_URL" = "$PROD_URL" ]; then
    echo "Refusing to build: staging Supabase URL is empty or the same as production."
    exit 1
  fi
fi

# Variables set in the shell win over any .env file in Create React App.
set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

echo "Building web bundle for: $ENV_NAME"
echo "Supabase: $REACT_APP_SUPABASE_URL"
npx craco build
npx cap sync android

if [ "$ENV_NAME" = "staging" ]; then
  echo "Done. In Android Studio pick build variant devDebug (Phase Dev)."
else
  echo "Done. In Android Studio pick build variant prodRelease (Phase)."
fi
