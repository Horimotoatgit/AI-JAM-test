"""
AI Logger Server - FastAPI backend for logging LLM interactions
Supports ChatGPT, Gemini, Claude, and other LLM services
"""

import os
import json
import asyncio
from datetime import datetime
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import aiofiles

# Configuration
SCRIPT_DIR = Path(__file__).parent.absolute()
LOG_DIR = SCRIPT_DIR / "logs"
LOG_DIR.mkdir(exist_ok=True)

app = FastAPI(
    title="AI Logger Server",
    description="Logs LLM (ChatGPT, Gemini, Claude) input/output to files",
    version="1.0.0"
)

# CORS middleware for Chrome extension
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LogEntry(BaseModel):
    """Model for log entry from Chrome extension"""
    service: str  # chatgpt, gemini, claude, etc.
    type: str  # input, output, conversation
    content: str
    url: Optional[str] = None
    conversation_id: Optional[str] = None
    timestamp: Optional[str] = None
    metadata: Optional[dict] = None


class LogResponse(BaseModel):
    """Response model for log operations"""
    success: bool
    message: str
    log_file: Optional[str] = None


def get_log_filename(service: str, date: datetime) -> str:
    """Generate log filename based on service and date"""
    date_str = date.strftime("%Y-%m-%d")
    return f"{service}_{date_str}.jsonl"


async def write_log(entry: LogEntry) -> str:
    """Write log entry to file"""
    now = datetime.now()

    # Create service-specific subdirectory
    service_dir = LOG_DIR / entry.service
    service_dir.mkdir(exist_ok=True)

    # Prepare log data
    log_data = {
        "timestamp": entry.timestamp or now.isoformat(),
        "service": entry.service,
        "type": entry.type,
        "content": entry.content,
        "url": entry.url,
        "conversation_id": entry.conversation_id,
        "metadata": entry.metadata,
        "logged_at": now.isoformat()
    }

    # Write to JSONL file (one JSON object per line)
    log_filename = get_log_filename(entry.service, now)
    log_path = service_dir / log_filename

    async with aiofiles.open(log_path, mode='a', encoding='utf-8') as f:
        await f.write(json.dumps(log_data, ensure_ascii=False) + "\n")

    return str(log_path)


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "running",
        "service": "AI Logger Server",
        "version": "1.0.0",
        "log_directory": str(LOG_DIR)
    }


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy"}


@app.post("/log", response_model=LogResponse)
async def log_entry(entry: LogEntry):
    """Log an LLM interaction"""
    try:
        log_path = await write_log(entry)
        return LogResponse(
            success=True,
            message=f"Logged {entry.type} for {entry.service}",
            log_file=log_path
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/log/batch", response_model=LogResponse)
async def log_batch(entries: list[LogEntry]):
    """Log multiple LLM interactions at once"""
    try:
        log_paths = []
        for entry in entries:
            log_path = await write_log(entry)
            log_paths.append(log_path)

        return LogResponse(
            success=True,
            message=f"Logged {len(entries)} entries",
            log_file=str(log_paths[-1]) if log_paths else None
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/logs")
async def list_logs():
    """List all log files"""
    logs = {}

    for service_dir in LOG_DIR.iterdir():
        if service_dir.is_dir():
            service_name = service_dir.name
            logs[service_name] = []
            for log_file in sorted(service_dir.glob("*.jsonl"), reverse=True):
                stat = log_file.stat()
                logs[service_name].append({
                    "filename": log_file.name,
                    "size_bytes": stat.st_size,
                    "modified": datetime.fromtimestamp(stat.st_mtime).isoformat()
                })

    return {"logs": logs}


@app.get("/logs/{service}")
async def get_service_logs(service: str, limit: int = 100):
    """Get recent logs for a specific service"""
    service_dir = LOG_DIR / service

    if not service_dir.exists():
        raise HTTPException(status_code=404, detail=f"No logs found for service: {service}")

    entries = []
    log_files = sorted(service_dir.glob("*.jsonl"), reverse=True)

    for log_file in log_files:
        if len(entries) >= limit:
            break

        async with aiofiles.open(log_file, mode='r', encoding='utf-8') as f:
            content = await f.read()
            for line in reversed(content.strip().split('\n')):
                if line:
                    try:
                        entries.append(json.loads(line))
                        if len(entries) >= limit:
                            break
                    except json.JSONDecodeError:
                        continue

    return {"service": service, "count": len(entries), "entries": entries}


@app.delete("/logs/{service}")
async def clear_service_logs(service: str):
    """Clear all logs for a specific service"""
    service_dir = LOG_DIR / service

    if not service_dir.exists():
        raise HTTPException(status_code=404, detail=f"No logs found for service: {service}")

    count = 0
    for log_file in service_dir.glob("*.jsonl"):
        log_file.unlink()
        count += 1

    return {"success": True, "message": f"Deleted {count} log files for {service}"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8788)
