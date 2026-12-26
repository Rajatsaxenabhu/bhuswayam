import asyncio
import json
from typing import Annotated
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import  StreamingResponse
from app.utils.exception import validate
from app.conf.logging.applog import logger
from app.conf.redis.redis_async_manager import async_redis_manager

router = APIRouter()

TERMINAL_STATES = {"success", "completed", "failed", "cancelled"}
SSE_POLL_TIMEOUT = 1.0
SSE_HEARTBEAT_INTERVAL = 15.0
SSE_MAX_DURATION = 3600.0
SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def _format_sse(data: dict) -> str:
    return f"data: {json.dumps(data)}\n\n"


def _decode_payload(raw) -> dict | None:
    if raw is None:
        return None
    if isinstance(raw, bytes):
        raw = raw.decode("utf-8", errors="replace")
    try:
        return json.loads(raw)
    except (TypeError, ValueError):
        return None


async def _stream_task_updates(request: Request, task_id: str):
    channel_key = f"opr_updates:{task_id}"
    status_key = f"opr_status:{task_id}"

    pubsub = async_redis_manager.pubsub()
    await pubsub.subscribe(channel_key)

    loop = asyncio.get_event_loop()
    started_at = loop.time()
    last_heartbeat = started_at
    last_emitted_status = None

    try:
        current_data = _decode_payload(await async_redis_manager.get(status_key))
        if current_data is None:
            yield _format_sse({"status": "error", "message": "task not found"})
            return

        yield _format_sse(current_data)
        last_emitted_status = current_data.get("status")

        if last_emitted_status in TERMINAL_STATES:
            return

        while True:
            if await request.is_disconnected():
                break

            if loop.time() - started_at > SSE_MAX_DURATION:
                logger.warning(f"[SSE] max duration reached task_id={task_id}")
                yield _format_sse({"status": "error", "message": "stream timeout"})
                break

            try:
                message = await pubsub.get_message(
                    ignore_subscribe_messages=True,
                    timeout=SSE_POLL_TIMEOUT,
                )
            except Exception:
                logger.exception(f"[SSE] redis read failed task_id={task_id}")
                yield _format_sse({"status": "error", "message": "stream interrupted"})
                break

            now = loop.time()

            if message is None:
                if now - last_heartbeat >= SSE_HEARTBEAT_INTERVAL:
                    yield ": keepalive\n\n"
                    last_heartbeat = now

                    snapshot = _decode_payload(await async_redis_manager.get(status_key))
                    snapshot_status = snapshot.get("status") if snapshot else None
                    if (
                        snapshot_status in TERMINAL_STATES
                        and snapshot_status != last_emitted_status
                    ):
                        yield _format_sse(snapshot)
                        last_emitted_status = snapshot_status
                        break
                continue

            data = _decode_payload(message.get("data"))
            if data is None:
                logger.warning(f"[SSE] invalid payload on {channel_key}")
                continue

            yield _format_sse(data)
            last_emitted_status = data.get("status")
            last_heartbeat = now

            if last_emitted_status in TERMINAL_STATES:
                break

    except asyncio.CancelledError:
        logger.info(f"[SSE] client cancelled task_id={task_id}")
        raise
    finally:
        try:
            await pubsub.unsubscribe(channel_key)
        except Exception:
            logger.exception(f"[SSE] unsubscribe failed task_id={task_id}")
        try:
            await pubsub.aclose()
        except Exception:
            logger.exception(f"[SSE] pubsub close failed task_id={task_id}")


@router.get("/task_status/{task_id}", status_code=status.HTTP_200_OK)
async def celery_task_status(request: Request, task_id: str):
    return StreamingResponse(
        _stream_task_updates(request, task_id),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )


@router.get("/taskresult/{task_id}",status_code=status.HTTP_201_CREATED)
@validate
async def task_result(task_id:str):
    return await async_redis_manager.get_json(task_id)



