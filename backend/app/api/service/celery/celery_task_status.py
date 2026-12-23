# from celery.result import AsyncResult
# from app.api.service.celery.task_update import celery_task_update, get_registered_subtasks, mark_cancelled
# from app.api.service.celery.workspace.workspace_status import mark_workspace_failed
# from app.conf.celery import app as celery_app
# from app.conf.logging.applog import logger


# REVOKE_SIGNAL = "SIGUSR1"


# def _collect_task_ids(root_id: str) -> set[str]:
#     ids: set[str] = set()
#     pending = [AsyncResult(root_id, app=celery_app)]
#     pending += [AsyncResult(sub_id, app=celery_app) for sub_id in get_registered_subtasks(root_id)]

#     while pending:
#         result = pending.pop()
#         if result.id in ids:
#             continue
#         ids.add(result.id)
#         pending.extend(result.children or [])
#         if result.parent is not None:
#             pending.append(result.parent)
#     return ids


# def cancel_task(task_id: str) -> None:
#     mark_cancelled(task_id)
#     ids = _collect_task_ids(task_id)
#     logger.info(f"[cancel_task] revoking {len(ids)} task(s) for task_id={task_id}")

#     celery_app.control.revoke(list(ids), terminate=True, signal=REVOKE_SIGNAL)

#     for id_ in ids:
#         try:
#             AsyncResult(id_, app=celery_app).forget()
#         except Exception:
#             logger.exception(f"[cancel_task] failed to forget task_id={id_}")

#     try:
#         mark_workspace_failed(task_id)
#     except Exception:
#         logger.exception(f"[cancel_task] failed to mark workspace for task_id={task_id}")
#     celery_task_update(task_id=task_id, status="cancelled", progress=0)


# @celery_app.task(bind=True, name="celery_task_stop", queue="internal_task")
# def celery_task_stop(self, task_id: str) -> None:
#     try:
#         cancel_task(task_id)
#     except Exception:
#         logger.exception(f"[celery_task_stop] failed task_id={task_id}")
#         raise
