import os
import re
from dataclasses import dataclass
from pathlib import Path

from reportlab.lib.colors import Color, HexColor, black, white
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

from app.api.service.celery import complex_text

BACKEND = Path(__file__).resolve().parents[4]
IMAGES = BACKEND / "media" 
ARTWORK = IMAGES / "templates"
FONTS_DIR = Path(os.environ.get("FONTS_DIR", BACKEND / "fonts"))

WIDTH, HEIGHT = 2184, 1688

MEDAL_COLORS = {
    "gold": ("#d97706", "#fbbf24", "#f59e0b"),
    "silver": ("#6b7280", "#d1d5db", "#9ca3af"),
    "bronze": ("#7c3e1d", "#cd854a", "#a65d2e"),
}
RIBBONS = (
    ("#dc2626", ((12, 46), (29.7, 50), (26, 95), (16, 84), (2, 93.5))),
    ("#b91c1c", ((48, 46), (30.3, 50), (34, 95), (44, 84), (58, 93.5))),
)

NAVY = Color(22 / 255, 65 / 255, 117 / 255)
BORDER = Color(47 / 255, 49 / 255, 146 / 255)
BAR = Color(3 / 255, 96 / 255, 172 / 255)
TEXT = Color(0.08, 0.08, 0.08)

BOLD, REGULAR, ITALIC, SANS = "Cambria-Bold", "Cambria", "Garamond-Italic", "Calibri"

FONT_FILES = {
    BOLD: "cambriab.ttf",
    REGULAR: "cambria.ttc",
    ITALIC: "garait.ttf",
    SANS: "calibri.ttf",
}


def _font_path(filename: str) -> Path:
    found = {
        path.name.lower(): path
        for folder in (BACKEND / "fonts", FONTS_DIR, IMAGES.parent / "fonts")
        for path in folder.glob("*")
    }
    return found[filename.lower()]


for font, filename in FONT_FILES.items():
    pdfmetrics.registerFont(TTFont(font, str(_font_path(filename))))


@dataclass(frozen=True)
class Artwork:
    path: Path
    left: float
    top: float
    width: float
    height: float


@dataclass(frozen=True)
class Signer:
    name: str
    title: str
    place: str
    signature: Artwork


INI_LOGO = Artwork(ARTWORK / "ini.png", 108.6, 79.3, 118.3, 117.7)
SWAYAM_LOGO = Artwork(ARTWORK / "swayam.png", 267.6, 66.2, 348.4, 144.1)
EMBLEM = Artwork(ARTWORK / "emblem.png", 994.5, 55.6, 194.3, 205.6)

NATIONAL_SIGNER = Signer(
    "Prof. Ashutosh Mohan",
    "National Coordinator, INI-SWAYAM",
    "Banaras Hindu University, Varanasi",
    Artwork(ARTWORK / "national_sign.png", -129.8, 1312.8, 294.2, 77.3),
)


@dataclass(frozen=True)
class BHU:
    logo: Artwork = Artwork(ARTWORK / "bhu.png", 1463.9, 54.9, 627.3, 171.2)
    coordinator: Signer | None = None
    partner_logo: Artwork | None = None


@dataclass(frozen=True)
class BHU_GIZ(BHU):
    partner_logo: Artwork | None = Artwork(ARTWORK / "giz.png", 71.2, 1309.5, 532.1, 173.2)


@dataclass(frozen=True)
class AMU:
    logo: Artwork = Artwork(ARTWORK / "amu.png", 1498.2, 69.5, 597.6, 177.8)
    coordinator: Signer | None = Signer(
        "Prof. Aasim Zafar",
        "Coordinator",
        "Aligarh Muslim University, Aligarh",
        Artwork(ARTWORK / "amu_sign.png", -105.5, 1271.2, 197.0, 128.9),
    )
    partner_logo: Artwork | None = None


@dataclass(frozen=True)
class RRU:
    logo: Artwork = Artwork(ARTWORK / "rru.png", 1855.2, 67.6, 238.6, 253.8)
    coordinator: Signer | None = Signer(
        "Dr. Ashutosh Mukund Pandey",
        "Coordinator",
        "Rashtriya Raksha University, Gandhinagar",
        Artwork(ARTWORK / "rru_sign.png", -175.5, 1267.3, 358.9, 136.8),
    )
    partner_logo: Artwork | None = None


class CertificateTemplate:
    data = None
    national_center = 385
    coordinator_center = 1800
    qr_center = 1080
    session_center = 1092

    def draw(self, page, values: dict):
        page.setTitle(f"SWAYAM Certificate - {values['Name']}")
        self._draw_frame(page)
        self._draw_header(page)
        self._draw_body(page, values)
        self._draw_qr(page, values)
        self._draw_signers(page)
        self._draw_bar(page, values)

    def _draw_frame(self, page):
        page.setStrokeColor(BORDER)
        page.setLineWidth(5)
        page.rect(42, HEIGHT - 1643, 2102, 1602)
        page.setFillColor(BAR)
        page.rect(40, HEIGHT - 1645, 2106, 109, stroke=0, fill=1)

    def _draw_header(self, page):
        for artwork in (INI_LOGO, SWAYAM_LOGO, EMBLEM, self.data.logo):
            _image(page, artwork)
        _text(page, 1092, 372, "SWAYAM ONLINE COURSE CERTIFICATION", BOLD, 60.7, NAVY, max_width=1700)
        _text(page, 1102, 417, "(Funded by the MoE, Govt.of India)", SANS, 38.4)

    def _draw_body(self, page, values: dict):
        _text(page, 1117, 556, "This Certificate is awarded to", ITALIC, 49.4)
        _text(page, 1117, 635, values["Name"], BOLD, 45.8)
        _text(page, 1097, 730, "for Successfully completing the course", ITALIC, 49.6)
        _text(page, 1071, 797, values["Course_Name"], BOLD, 45.5)
        _text(page, 1092, 889, "offered by", ITALIC, 50)
        _text(page, 1092, 942, values["Course_Coordinator_Name"], BOLD, 45)

        score = values["Total_Percentage"].rstrip("% ") + "%"
        _line(page, 1003, 1032, [("with a consolidated score of  ", ITALIC, 49.6), (score, BOLD, 44.7)], TEXT, 1300)

        _draw_marks(page, values)
        _draw_photo(page, values.get("Photo_path"))

        colors = MEDAL_COLORS.get(values.get("Medal", "").lower())
        if colors:
            _draw_medal(page, colors, 1890, 776, 150, 226)

    def _draw_qr(self, page, values: dict):
        qr_path = values.get("QR_path")
        if qr_path and Path(qr_path).is_file():
            _image(page, Artwork(Path(qr_path), self.qr_center - 88.5, 1270, 177, 177))

        session = re.sub(r"\s*session$", "", values["Semester"], flags=re.I)
        _text(page, self.session_center, 1485, f"{session} Session", BOLD, 31.6, max_width=420)
        _text(page, self.session_center, 1522, f"({values['Week']} week course)", REGULAR, 31, max_width=420)

    def _draw_signers(self, page):
        _draw_signer(page, self.national_center, NATIONAL_SIGNER)
        if self.data.coordinator:
            _draw_signer(page, self.coordinator_center, self.data.coordinator)
        if self.data.partner_logo:
            _image(page, self.data.partner_logo)

    def _draw_bar(self, page, values: dict):
        page.setFillColor(white)
        page.setFont(BOLD, 42.7)
        page.drawString(98, HEIGHT - 1601, f"Roll No: {values['RollNo']}")
        page.setFont(BOLD, 39.7)
        page.drawString(1290, HEIGHT - 1601, f"No. of credits recommendation: {values['Credits']}")


class BHUTemplate(CertificateTemplate):
    data = BHU()
    national_center = 1809
    qr_center = 236
    session_center = 248


class BHU_GIZTemplate(CertificateTemplate):
    data = BHU_GIZ()
    national_center = 1809


class AMUTemplate(CertificateTemplate):
    data = AMU()


class RRUTemplate(CertificateTemplate):
    data = RRU()
    coordinator_center = 1754


TEMPLATES = {
    "BHU": BHUTemplate(),
    "BHU_GIZ": BHU_GIZTemplate(),
    "AMU": AMUTemplate(),
    "RRU": RRUTemplate(),
}


def get_template(institute_code: str) -> CertificateTemplate:
    template = TEMPLATES.get(institute_code.upper())
    if template is None:
        raise ValueError(f"No certificate template for institute code '{institute_code}'")
    return template


def _draw_signer(page, center, signer: Signer):
    sign = signer.signature
    _image(page, Artwork(sign.path, center + sign.left, sign.top, sign.width, sign.height))
    _text(page, center, 1437, signer.name, BOLD, 41.7, max_width=620)
    _text(page, center, 1476, signer.title, REGULAR, 38.4, max_width=620)
    _text(page, center, 1514, signer.place, REGULAR, 39, max_width=620)


def _draw_marks(page, values: dict):
    edges = [483, 845, 1092, 1454, 1701]
    cells = [
        ("Online Assignments", 49.4),
        (values["Internal_Marks"], 53),
        ("Proctored Exam", 50),
        (values["External_Marks"], 53),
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


def _image(page, artwork: Artwork):
    page.drawImage(
        ImageReader(str(artwork.path)), artwork.left, HEIGHT - artwork.top - artwork.height,
        artwork.width, artwork.height, mask="auto", preserveAspectRatio=True, anchor="c",
    )


def _text(page, center, baseline, text, font, size, color=TEXT, max_width=1250):
    _line(page, center, baseline, [(text, font, size)], color, max_width)


def _runs(parts):
    for text, font, size in parts:
        for index, piece in enumerate(complex_text.SPLIT.split(text)):
            if not piece:
                continue
            if index % 2:
                yield piece, complex_text.choose_font(piece, font == BOLD, _font_path), complex_text.fit(piece, size), True
            else:
                yield piece, font, size, False


def _width(text, font, size, shaped):
    return complex_text.width(text, font, size) if shaped else pdfmetrics.stringWidth(text, font, size)


def _line(page, center, baseline, parts, color, max_width):
    runs = list(_runs(parts))
    width = sum(_width(*run) for run in runs)
    scale = min(1, max_width / width)
    x = center - width * scale / 2
    page.setFillColor(color)
    for text, font, size, shaped in runs:
        if shaped:
            complex_text.draw(page, x, HEIGHT - baseline, text, font, size * scale)
        else:
            page.setFont(font, size * scale)
            page.drawString(x, HEIGHT - baseline, text)
        x += _width(text, font, size * scale, shaped)
