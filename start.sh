#!/bin/bash
cd "$(dirname "$0")"

if [ ! -d "node_modules" ]; then
  echo "Installing dependencies for the first time, please wait..."
  npm install
fi

echo "Starting the app..."
npm run dev &
SERVER_PID=$!

sleep 5

# Open browser (works on Mac; on Linux, uses xdg-open if available)
if command -v open &> /dev/null; then
  open http://localhost:3000
elif command -v xdg-open &> /dev/null; then
  xdg-open http://localhost:3000
fi

echo ""
echo "The app is running. Press Ctrl+C in this window to stop it."
wait $SERVER_PID
