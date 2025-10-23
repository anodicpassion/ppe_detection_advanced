#!/bin/bash
echo "🚀 Starting PPE Detection System..."
echo

# Start Backend
echo "👉 Starting Backend Server on port 5500..."
(cd "$(dirname "$0")" && python3 app.py) &

# Wait a bit
sleep 3

# Start Frontend
echo "👉 Starting Frontend Server on port 3000..."
(cd "$(dirname "$0")/frontend" && npm run dev) &

echo
echo "✅ Both servers are starting..."
echo "   Backend:  http://localhost:5500"
echo "   Frontend: http://localhost:3000"
echo
wait