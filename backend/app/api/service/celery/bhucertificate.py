from io import BytesIO
from pathlib import Path

import pypdfium2
from reportlab.pdfgen import canvas

from app.api.service.celery.certificate_templates import HEIGHT, WIDTH, get_template
from app.api.service.celery.task_update import celery_task_update, count_done, dispatch_trackable_chord
from app.conf.celery import app, log
from app.database.config.dependency import celery_session
from app.database.crud.swayam_sync_crud import Userdetails_Crud, Workspace_Crud
from app.utils.name import user_file_name

BATCH_SIZE = 100
PAGE_SIZE = (792, 792 * HEIGHT / WIDTH)
IMAGE_DPI = 900
NO_CERTIFICATE = {"absent", "fail", "failed"}
REQUIRED = [
    "Name", "RollNo", "Course_Name", "Course_Coordinator_Name", "Total_Percentage",
    "Internal_Marks", "External_Marks", "Credits", "Semester", "Week", "Institue_Code",
]


def generate_certificate(user, output_path, qr_path=None) -> Path:
    data = _read_user(user)
    if qr_path:
        data["QR_path"] = str(qr_path)
    template = get_template(data["Institue_Code"])
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    buffer = BytesIO()
    page = canvas.Canvas(buffer, pagesize=PAGE_SIZE)
    page.scale(PAGE_SIZE[0] / WIDTH, PAGE_SIZE[0] / WIDTH)
    template.draw(page, data)
    page.save()

    if output_path.suffix.lower() == ".pdf":
        output_path.write_bytes(buffer.getvalue())
    else:
        document = pypdfium2.PdfDocument(buffer.getvalue())
        image = document[0].render(scale=IMAGE_DPI / 72).to_pil().convert("RGB")
        image.save(output_path, dpi=(IMAGE_DPI, IMAGE_DPI), quality=95, subsampling=0)
        document.close()
    return output_path


def _read_user(user) -> dict:
    if not isinstance(user, dict):
        user = {column.name: getattr(user, column.name) for column in user.__table__.columns}
    data = {key: "" if value is None else str(value).strip() for key, value in user.items()}

    if data.get("Medal", "").lower() in NO_CERTIFICATE:
        raise ValueError(f"{data.get('Name')} is marked {data['Medal']}")

    empty = [key for key in REQUIRED if not data.get(key)]
    if empty:
        raise ValueError(f"Empty fields: {', '.join(empty)}")

    names = data["Course_Coordinator_Name"].replace('"', "").splitlines()
    data["Course_Coordinator_Name"] = " & ".join(name.strip() for name in names if name.strip())
    return data


@app.task(bind=True, name="celery_certificate", pydantic=True, queue="default")
def celery_certificate(self, workspace_id: int):
    task_id = self.request.id
    celery_task_update(task_id=task_id, status="started", progress=10)
    try:
        with celery_session() as db:
            ids = [user.id for user in Userdetails_Crud(db).get_works_user_certificate(workspace_id)]
            storage_path = Workspace_Crud(db).get(workspace_id).storage_path

        if not ids:
            celery_task_update(task_id=task_id, status="success", progress=100)
            return

        header = [
            certificate_batch.s(task_id, ids[start:start + BATCH_SIZE], storage_path, len(ids))
            for start in range(0, len(ids), BATCH_SIZE)
        ]
        dispatch_trackable_chord(task_id, header, certificate_finish.s(task_id))
    except Exception:
        celery_task_update(task_id=task_id, status="failed", progress=0)
        raise


def _report_progress(task_id: str, amount: int, total: int):
    done = count_done(task_id, amount)
    percent = min(10 + done * 89 // total, 99)
    if percent != min(10 + (done - amount) * 89 // total, 99):
        celery_task_update(task_id=task_id, status="started", progress=percent)


@app.task(name="certificate_batch", queue="default")
def certificate_batch(task_id: str, ids: list[int], storage_path: str, total: int):
    saved, processed = [], 0
    try:
        with celery_session() as db:
            crud = Userdetails_Crud(db)
            for user in crud.get_by_ids(ids):
                path = Path(storage_path) / "certificate" / f"{user_file_name(user)}.pdf"
                try:
                    if not user.QR_Path or not Path(user.QR_Path).is_file():
                        raise ValueError(f"QR code is missing for {user.AppNo}")
                    generate_certificate(user, path, user.QR_Path)
                    saved.append({"id": user.id, "Certificate_path": str(path)})
                except Exception:
                    log.exception(f"certificate failed for user id {user.id}")
                processed += 1
                _report_progress(task_id, 1, total)
            crud.update_many(saved)
    except Exception:
        log.exception(f"certificate batch failed task_id={task_id}")
        saved = []

    if processed < len(ids):
        _report_progress(task_id, len(ids) - processed, total)
    return {"total": len(ids), "failed": len(ids) - len(saved)}


@app.task(name="certificate_finish", queue="default")
def certificate_finish(results: list[dict], task_id: str):
    total = sum(result["total"] for result in results)
    failed = sum(result["failed"] for result in results)
    message = f"{failed} of {total} certificates could not be generated." if failed else None
    celery_task_update(
        task_id=task_id,
        status="failed" if failed == total else "success",
        progress=100,
        message=message,
    )
