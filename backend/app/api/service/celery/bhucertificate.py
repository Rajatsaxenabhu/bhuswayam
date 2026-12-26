import os
import re
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from app.conf.celery import app,log
import pypdfium2
from reportlab.lib.colors import Color, HexColor, black, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader

from app.api.service.celery.task_update import celery_task_update, count_done, dispatch_trackable_chord
from app.database.crud.swayam_sync_crud import Userdetails_Crud, Workspace_Crud
from app.database.config.dependency import celery_session
from app.utils.name import Unique_name

BACKEND = Path(__file__).resolve().parents[4]
IMAGES = BACKEND / "media" / "images"
FONTS_DIR = Path(os.environ.get("FONTS_DIR", BACKEND / "fonts"))
BATCH_SIZE = 100

@dataclass(frozen=True)
class Assets:
    ini_logo: Path = IMAGES / "ini_sharp_3x.png"
    swayam_logo: Path = IMAGES / "swayam_sharp_3x.png"
    emblem: Path = IMAGES / "emblem_sharp_3x.png"
    national_signature: Path = IMAGES / "national_sign_sharp_3x.png"


@dataclass(frozen=True)
class Institute:
    logo: Path = IMAGES / "bhu_logo_hd_3x.png"
    signer_name: str = ""
    signer_title: str = "Coordinator"
    signer_place: str = "Banaras Hindu University, Varanasi"
    signature: Path | None = None


WIDTH, HEIGHT = 2184, 1688
PAGE_SIZE = (792, 792 * HEIGHT / WIDTH)
IMAGE_DPI = 900
MEDAL_COLORS = {
    "gold": ("#d97706", "#fbbf24", "#f59e0b"),
    "silver": ("#6b7280", "#d1d5db", "#9ca3af"),
    "bronze": ("#7c3e1d", "#cd854a", "#a65d2e"),
}
RIBBONS = (
    ("#dc2626", ((12, 46), (29.7, 50), (26, 95), (16, 84), (2, 93.5))),
    ("#b91c1c", ((48, 46), (30.3, 50), (34, 95), (44, 84), (58, 93.5))),
)
NO_CERTIFICATE = {"absent", "fail", "failed"}
REQUIRED = [
    "Name", "RollNo", "Course_Name", "Course_Coordinator_Name", "Total_Percentage",
    "Internal_Marks", "External_Marks", "Credits", "Semester", "Week",
]

NAVY = Color(39 / 255, 71 / 255, 118 / 255)
BORDER = Color(51 / 255, 55 / 255, 142 / 255)
BAR = Color(46 / 255, 109 / 255, 176 / 255)
TEXT = Color(0.08, 0.08, 0.08)

BOLD, REGULAR, ITALIC, SANS = "Cambria-Bold", "Cambria", "Garamond-Italic", "Calibri"


FONT_FILES = {
    BOLD: ("cambriab.ttf",),
    REGULAR: ("cambria.ttc",),
    ITALIC: ("garait.ttf",),
    SANS: ("calibri.ttf",),
}


def _font_path(filenames: tuple[str, ...]) -> Path:
    found = {
        path.name.lower(): path
        for folder in (BACKEND / "fonts", FONTS_DIR, IMAGES.parent / "fonts")
        for path in folder.glob("*")
    }
    return next(found[name.lower()] for name in filenames if name.lower() in found)


for font, filenames in FONT_FILES.items():
    pdfmetrics.registerFont(TTFont(font, str(_font_path(filenames))))


def generate_certificate(user, output_path) -> Path:
    data = _read_user(user)
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    buffer = BytesIO()
    page = canvas.Canvas(buffer, pagesize=PAGE_SIZE)
    page.scale(PAGE_SIZE[0] / WIDTH, PAGE_SIZE[0] / WIDTH)
    _draw(page, data)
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


def _draw(page, data):
    page.setTitle(f"SWAYAM Certificate - {data['Name']}")

    page.setStrokeColor(BORDER)
    page.setLineWidth(5)
    page.rect(42, HEIGHT - 1643, 2102, 1602)
    page.setFillColor(BAR)
    page.rect(40, HEIGHT - 1645, 2106, 109, stroke=0, fill=1)

    _image(page, Assets.ini_logo, 105, 76, 125, 124)
    _image(page, Assets.swayam_logo, 264, 62, 356, 152)
    _image(page, Assets.emblem, 990, 52, 204, 214)
    _image(page, Institute.logo, 1497, 72, 603, 170)

    _text(page, 1092, 372, "SWAYAM ONLINE COURSE CERTIFICATION", BOLD, 60.7, NAVY, max_width=1700)
    _text(page, 1102, 417, "(Funded by the MoE, Govt.of India)", SANS, 38.4)
    _text(page, 1117, 556, "This Certificate is awarded to", ITALIC, 49.4)
    _text(page, 1117, 635, data["Name"], BOLD, 45.8)
    _text(page, 1097, 730, "for Successfully completing the course", ITALIC, 49.6)
    _text(page, 1071, 797, data["Course_Name"], BOLD, 45.5)
    _text(page, 1092, 889, "offered by", ITALIC, 50)
    _text(page, 1092, 942, data["Course_Coordinator_Name"], BOLD, 45)

    score = data["Total_Percentage"].rstrip("% ") + "%"
    _line(page, 1003, 1032, [("with a consolidated score of  ", ITALIC, 49.6), (score, BOLD, 44.7)], TEXT, 1300)

    _draw_marks(page, data)
    _draw_photo(page, data.get("Photo_path"))

    colors = MEDAL_COLORS.get(data.get("Medal", "").lower())
    if colors:
        _draw_medal(page, colors, 1890, 776, 150, 226)

    if data.get("QR_path") and Path(data["QR_path"]).is_file():
        _image(page, data["QR_path"], 149, 1273, 172, 172)

    session = re.sub(r"\s*session$", "", data["Semester"], flags=re.I)
    _text(page, 248, 1485, f"{session} Session", BOLD, 31.6, max_width=420)
    _text(page, 248, 1522, f"({data['Week']} week course)", REGULAR, 31, max_width=420)

    _signer(
        page, 1809, Assets.national_signature, "Prof. Ashutosh Mohan",
        "National Coordinator, INI-SWAYAM", "Banaras Hindu University, Varanasi",
    )
    if Institute.signer_name:
        _signer(
            page, 1092, Institute.signature, Institute.signer_name,
            Institute.signer_title, Institute.signer_place,
        )

    page.setFillColor(white)
    page.setFont(BOLD, 42.7)
    page.drawString(98, HEIGHT - 1601, f"Roll No: {data['RollNo']}")
    page.setFont(BOLD, 39.7)
    page.drawString(1290, HEIGHT - 1601, f"No. of credits recommendation: {data['Credits']}")


def _signer(page, center, signature, name, title, place):
    if signature:
        _image(page, signature, center - 140, 1305, 310, 93)
    _text(page, center, 1437, name, BOLD, 41.7, max_width=620)
    _text(page, center, 1476, title, REGULAR, 38.4, max_width=620)
    _text(page, center, 1514, place, REGULAR, 39, max_width=620)


def _draw_marks(page, data):
    edges = [483, 845, 1092, 1454, 1701]
    cells = [
        ("Online Assignments", 49.4),
        (data["Internal_Marks"], 53),
        ("Proctored Exam", 50),
        (data["External_Marks"], 53),
    ]
    page.setStrokeColor(black)
    page.setLineWidth(1.5)
    page.grid(edges, [HEIGHT - 1137, HEIGHT - 1059])
    for left, right, (text, size) in zip(edges, edges[1:], cells):
        _text(page, (left + right) / 2, 1112, text, ITALIC, size, max_width=right - left - 16)


def _draw_photo(page, photo_path):
    left, top, width, height = 1835, 523, 258, 233
    bottom = HEIGHT - top - height

    if photo_path and Path(photo_path).is_file():
        page.drawImage(ImageReader(str(photo_path)), left, bottom, width, height)

    page.setStrokeColor(black)
    page.setLineWidth(5)
    page.rect(left, bottom, width, height)


def _draw_medal(page, colors, left, top, width, height):
    scale = min(width / 60, height / 96)

    page.saveState()
    page.translate(left + (width - 60 * scale) / 2, HEIGHT - top)
    page.scale(scale, -scale)

    for color, points in RIBBONS:
        ribbon = page.beginPath()
        ribbon.moveTo(*points[0])
        for point in points[1:]:
            ribbon.lineTo(*point)
        ribbon.close()
        page.setFillColor(HexColor(color))
        page.drawPath(ribbon, stroke=0, fill=1)

    for color, radius in zip(colors, (30, 25, 20)):
        page.setFillColor(HexColor(color))
        page.circle(30, 30, radius, stroke=0, fill=1)

    page.restoreState()


def _image(page, path, left, top, width, height):
    page.drawImage(
        ImageReader(str(path)), left, HEIGHT - top - height, width, height,
        mask="auto", preserveAspectRatio=True, anchor="c",
    )


def _text(page, center, baseline, text, font, size, color=TEXT, max_width=1250):
    _line(page, center, baseline, [(text, font, size)], color, max_width)


def _line(page, center, baseline, parts, color, max_width):
    width = sum(pdfmetrics.stringWidth(text, font, size) for text, font, size in parts)
    scale = min(1, max_width / width)
    x = center - width * scale / 2
    page.setFillColor(color)
    for text, font, size in parts:
        page.setFont(font, size * scale)
        page.drawString(x, HEIGHT - baseline, text)
        x += pdfmetrics.stringWidth(text, font, size * scale)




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
                path = Path(storage_path) / "certificate" / Unique_name.unique_with_ext("pdf")
                try:
                    generate_certificate(user, path)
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
