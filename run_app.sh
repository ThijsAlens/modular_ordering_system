#!/bin/bash

set -e

echo "Starting the application..."

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ -z "$VIRTUAL_ENV" ]; then
    if [ -f "venv/bin/activate" ]; then
        echo "Activating virtual environment..."
        source venv/bin/activate
    else
        echo "Error: venv/bin/activate not found."
        echo "Please run this script from the project root."
        exit 1
    fi
fi

CLEANED_UP=0
BACK_PID=""
FRONT_PID=""

cleanup() {
    if [ "$CLEANED_UP" -eq 1 ]; then
        return
    fi
    CLEANED_UP=1

    trap - SIGINT SIGTERM EXIT
    echo -e "\nShutting down servers..."

    for pid in "$FRONT_PID" "$BACK_PID"; do
        if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
            kill -TERM "$pid" 2>/dev/null || true
        fi
    done

    wait 2>/dev/null || true
    echo "Done."
}

trap cleanup SIGINT SIGTERM EXIT

if [ "$1" == "dev" ]; then
    echo "Starting application in development mode..."
    export APP_ENV="development"

    echo "Starting backend server (dev) on http://127.0.0.1:8000..."
    uvicorn back_end.REST_API.main:back_end --reload --host 0.0.0.0 --port 8000 &

    echo "Starting front_end server (dev) on http://127.0.0.1:9000..."
    uvicorn front_end.REST_API.main:front_end --reload --host 0.0.0.0 --port 9000 &

    echo "---------------------------------------------------"
    echo "Both servers running. Press Ctrl+C to stop them all."
    echo "Backend:   http://127.0.0.1:8000"
    echo "front_end: http://127.0.0.1:9000"
    echo "---------------------------------------------------"

    wait -n
else
    echo "Starting application in production mode..."
    export APP_ENV="production"

    echo "Starting backend server (prod) on http://0.0.0.0:8000..."
    gunicorn -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000 back_end.REST_API.main:back_end &

    echo "Starting front_end server (prod) on http://0.0.0.0:9000..."
    gunicorn -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:9000 front_end.REST_API.main:front_end
fi