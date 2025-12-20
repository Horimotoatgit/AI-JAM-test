#!/usr/bin/env bash
#
# AI Logger Server Startup Script for Rocky Linux
# Logs LLM (ChatGPT, Gemini, Claude) input/output to files
#

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

LOG_DIR="$SCRIPT_DIR/logs"
VENV_DIR="$SCRIPT_DIR/.venv"
PID_FILE="$SCRIPT_DIR/server.pid"
LOG_FILE="$SCRIPT_DIR/server.log"
HOST="127.0.0.1"
PORT="8788"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Python 3 is available
check_python() {
    if command -v python3 &> /dev/null; then
        PYTHON_CMD="python3"
    elif command -v python &> /dev/null; then
        PYTHON_CMD="python"
    else
        print_error "Python 3 is not installed. Please install it first:"
        echo "  sudo dnf install python3 python3-pip python3-venv"
        exit 1
    fi

    # Check Python version
    PY_VERSION=$($PYTHON_CMD -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
    print_status "Found Python $PY_VERSION"
}

# Create virtual environment if it doesn't exist
setup_venv() {
    if [ ! -d "$VENV_DIR" ]; then
        print_status "Creating virtual environment..."
        $PYTHON_CMD -m venv "$VENV_DIR"
        if [ $? -ne 0 ]; then
            print_error "Failed to create virtual environment."
            print_warning "On Rocky Linux, you may need to install python3-venv:"
            echo "  sudo dnf install python3-pip"
            exit 1
        fi
    fi

    # Activate virtual environment
    source "$VENV_DIR/bin/activate"
    print_status "Virtual environment activated"
}

# Install dependencies
install_deps() {
    print_status "Installing/updating dependencies..."
    pip install --upgrade pip -q 2>/dev/null || pip install --upgrade pip
    pip install -q fastapi uvicorn "uvicorn[standard]" aiofiles 2>/dev/null || \
        pip install fastapi uvicorn "uvicorn[standard]" aiofiles
    print_status "Dependencies installed"
}

# Create logs directory
setup_logs() {
    if [ ! -d "$LOG_DIR" ]; then
        mkdir -p "$LOG_DIR"
        print_status "Created logs directory: $LOG_DIR"
    fi
}

# Check if server is already running
check_running() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p "$PID" > /dev/null 2>&1; then
            print_warning "Server is already running (PID: $PID)"
            echo "Use '$0 stop' to stop the server first"
            exit 1
        else
            rm -f "$PID_FILE"
        fi
    fi
}

# Start server
start_server() {
    check_running

    print_status "Starting AI Logger server..."
    echo ""
    echo "=========================================="
    echo "  AI Logger Server"
    echo "  URL: http://$HOST:$PORT"
    echo "  Logs: $LOG_DIR"
    echo "=========================================="
    echo ""

    # Start uvicorn
    uvicorn logger_server:app --host "$HOST" --port "$PORT" --reload &
    SERVER_PID=$!
    echo $SERVER_PID > "$PID_FILE"

    print_status "Server started with PID: $SERVER_PID"
    print_status "Press Ctrl+C to stop the server"

    # Wait for the server process
    wait $SERVER_PID
}

# Start server in foreground (default)
start_foreground() {
    check_running

    print_status "Starting AI Logger server in foreground..."
    echo ""
    echo "=========================================="
    echo "  AI Logger Server"
    echo "  URL: http://$HOST:$PORT"
    echo "  Logs: $LOG_DIR"
    echo "=========================================="
    echo ""

    uvicorn logger_server:app --host "$HOST" --port "$PORT" --reload
}

# Start server in background
start_background() {
    check_running

    print_status "Starting AI Logger server in background..."

    nohup uvicorn logger_server:app --host "$HOST" --port "$PORT" > "$LOG_FILE" 2>&1 &
    SERVER_PID=$!
    echo $SERVER_PID > "$PID_FILE"

    sleep 2

    if ps -p "$SERVER_PID" > /dev/null 2>&1; then
        print_status "Server started successfully"
        echo "  PID: $SERVER_PID"
        echo "  URL: http://$HOST:$PORT"
        echo "  Log: $LOG_FILE"
    else
        print_error "Failed to start server. Check $LOG_FILE for details"
        exit 1
    fi
}

# Stop server
stop_server() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p "$PID" > /dev/null 2>&1; then
            print_status "Stopping server (PID: $PID)..."
            kill "$PID"
            rm -f "$PID_FILE"
            print_status "Server stopped"
        else
            print_warning "Server process not found"
            rm -f "$PID_FILE"
        fi
    else
        print_warning "No PID file found. Server may not be running."
    fi
}

# Show server status
status_server() {
    if [ -f "$PID_FILE" ]; then
        PID=$(cat "$PID_FILE")
        if ps -p "$PID" > /dev/null 2>&1; then
            print_status "Server is running (PID: $PID)"
            echo "  URL: http://$HOST:$PORT"
        else
            print_warning "PID file exists but server is not running"
        fi
    else
        print_warning "Server is not running"
    fi
}

# Show help
show_help() {
    echo "AI Logger Server - Rocky Linux"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  start      Start server in foreground (default)"
    echo "  background Start server in background"
    echo "  stop       Stop the background server"
    echo "  status     Show server status"
    echo "  help       Show this help message"
    echo ""
    echo "Requirements for Rocky Linux:"
    echo "  sudo dnf install python3 python3-pip"
    echo ""
}

# Main
main() {
    check_python
    setup_venv
    install_deps
    setup_logs

    case "${1:-start}" in
        start)
            start_foreground
            ;;
        background)
            start_background
            ;;
        stop)
            stop_server
            ;;
        status)
            status_server
            ;;
        help|--help|-h)
            show_help
            ;;
        *)
            print_error "Unknown command: $1"
            show_help
            exit 1
            ;;
    esac
}

main "$@"
