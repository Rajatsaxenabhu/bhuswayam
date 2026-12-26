from app.conf.redis.redis_manager import redis_manager
from celery import chord
import json
import uuid

def mark_cancelled(task_id: str) -> None:
    redis_manager.setex(f"cancelled:{task_id}", 10800, "1")

def is_cancelled(task_id: str) -> bool:
    return bool(redis_manager.get(f"cancelled:{task_id}"))

def celery_task_update(task_id: str, status: str, progress: int = 0, message: str | None = None):
    if status == "failed" and is_cancelled(task_id):
        status = "cancelled"
    data = {
        "task_id": task_id,
        "status": status,
        "progress": progress,
    }
    if message:
        data["message"] = message
    payload = json.dumps(data)
    channel = f"opr_updates:{task_id}"
    redis_manager.setex(f"opr_status:{task_id}", 3600, payload)
    redis_manager.publish(channel, payload)

def count_done(task_id: str, amount: int) -> int:
    key = f"opr_done:{task_id}"
    total = redis_manager.client().incrby(key, amount)
    redis_manager.client().expire(key, 86400)
    return total

def dispatch_pending(task, args: tuple = (), kwargs: dict = None) -> str:
    task_id = str(uuid.uuid4())
    celery_task_update(task_id=task_id, status="pending", progress=0)
    try:
        task.apply_async(args=args, kwargs=kwargs or {}, task_id=task_id)
    except Exception:
        celery_task_update(task_id=task_id, status="failed", progress=0)
        raise
    return task_id

def celery_result(task_id: str,result:str):
    redis_manager.setex(f"result:{task_id}", 3600, result)

def register_subtasks(task_id: str, celery_ids: list) -> None:
    if not celery_ids:
        return
    redis_manager.setex(f"opr_subtasks:{task_id}", 10800, json.dumps(celery_ids))

def get_registered_subtasks(task_id: str) -> list:
    raw = redis_manager.get(f"opr_subtasks:{task_id}")
    if not raw:
        return []
    try:
        return json.loads(raw)
    except (TypeError, ValueError):
        return []

def dispatch_trackable_chord(task_id: str, header, callback):
    chord_result = chord(header)(callback)
    group_result = chord_result.parent
    subtask_ids = [child.id for child in (group_result.children or [])] if group_result else []
    subtask_ids.append(chord_result.id)
    register_subtasks(task_id, subtask_ids)
    return chord_result