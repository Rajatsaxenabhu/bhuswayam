import argparse
import csv
import re
import sys
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import Color, black, white
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas


class Config:
    BASE = Path(__file__).resolve().parent
    IMAGES = BASE / "images"
    PHOTOS = BASE / "photos"
    FONTS_DIR = BASE / "fonts"
    DATA_FILE = BASE / "Book1.xlsx"
    OUTPUT = BASE / "output"

    SHOW_PHOTO = False
    SHOW_QR = False

    SIGN_NAME = "Prof. Ashutosh Mohan"
    SIGN_TITLE = "National Coordinator, INI-SWAYAM"
    SIGN_PLACE = "Banaras Hindu University, Varanasi"

    REQUIRED = [
        "Roll_No", "Name", "CourseName", "Course_Coordinator_Name", "Total_Percentage",
        "Internal_Marks", "External_Marks", "Credits", "Session", "Weeks",
    ]
    OPTIONAL = ["Photo_Name", "Medal", "QR_Code"]
    COLUMNS = REQUIRED + OPTIONAL
    OTHER_NAMES = {
        "totalpercentage": "Total_Percentage",
        "semester": "Session",
        "week": "Weeks",
    }
    NO_CERTIFICATE = ["absent", "fail", "failed"]
    SERIF_COLUMNS = ["Course_Coordinator_Name", "Total_Percentage"]

    FONTS = {
        "Sans": "Carlito-Regular.ttf",
        "Sans-Bold": "Carlito-Bold.ttf",
        "Serif": "PlayfairDisplay-Regular.ttf",
        "Serif-Italic": "PlayfairDisplay-Italic.ttf",
        "Serif-BoldItalic": "PlayfairDisplay-BoldItalic.ttf",
    }

    @classmethod
    def load_fonts(cls):
        for name, filename in cls.FONTS.items():
            pdfmetrics.registerFont(TTFont(name, str(cls.FONTS_DIR / filename)))


class Colors:
    NAVY = Color(0.114, 0.231, 0.447)
    BORDER = Color(0.118, 0.259, 0.624)
    BAR = Color(0, 0.353, 0.612)
    DARK = Color(0.059, 0.090, 0.165)
    TEXT = Color(0.118, 0.161, 0.231)
    GREY = Color(0.2, 0.255, 0.333)
    BOX = Color(0.392, 0.455, 0.545)


class StudentData:
    def __init__(self, path):
        self.path = path

    def read(self):
        table = self._read_table()
        if not table:
            sys.exit(f"{self.path} is empty")

        header = [self._column_name(value) for value in table[0]]
        missing = [column for column in Config.COLUMNS if column not in header]
        if missing:
            sys.exit(f"{self.path} is missing columns: {', '.join(missing)}")

        rows = []
        for number, values in enumerate(table[1:], start=2):
            if rows and self._is_split(rows[-1][1]):
                self._join_split_row(rows[-1][1], values)
                continue
            row = dict.fromkeys(header, "")
            for column, value in zip(header, values):
                row[column] = self._clean(value, column)
            if any(row.values()):
                rows.append((number, row))

        for _, row in rows:
            row["Course_Coordinator_Name"] = self._join_names(row["Course_Coordinator_Name"])
        return rows

    @staticmethod
    def _column_name(value):
        def simple(text):
            return re.sub(r"[^a-z0-9]", "", str(text or "").lower())

        names = {simple(column): column for column in Config.COLUMNS} | Config.OTHER_NAMES
        return names.get(simple(value), str(value or "").strip())

    @staticmethod
    def _is_split(row):
        return row["Course_Coordinator_Name"].count('"') == 1

    def _join_split_row(self, row, values):
        row["Course_Coordinator_Name"] += "\n" + self._clean(values[0])
        if len(values) > 1 and not row["Weeks"]:
            row["Weeks"] = self._clean(values[1])

    @staticmethod
    def _join_names(text):
        names = [name.strip() for name in text.replace('"', "").splitlines()]
        return " & ".join(name for name in names if name)

    def _read_table(self):
        if self.path.suffix.lower() == ".xlsx":
            sheet = load_workbook(self.path, data_only=True).active
            return list(sheet.iter_rows(values_only=True))
        with open(self.path, newline="", encoding="utf-8-sig") as file:
            return list(csv.reader(file))

    @staticmethod
    def _clean(value, column=""):
        if value is None:
            return ""
        if isinstance(value, datetime):
            if column == "Credits":
                return f"{value.month}/{value.day}"
            return value.strftime("%B %Y")
        if isinstance(value, float):
            value = f"{round(value, 2):g}"
        return str(value).strip()

    @staticmethod
    def find_problem(row):
        if row["Medal"].lower() in Config.NO_CERTIFICATE:
            return f"{row['Name']} is marked {row['Medal']}"

        empty = [column for column in Config.REQUIRED if not row[column]]
        if empty:
            return f"empty columns: {', '.join(empty)}"

        for column in Config.REQUIRED:
            font = "Serif-BoldItalic" if column in Config.SERIF_COLUMNS else "Sans-Bold"
            glyphs = pdfmetrics.getFont(font).face.charToGlyph
            bad = sorted({letter for letter in row[column] if ord(letter) not in glyphs})
            if bad:
                return f"{column} has letters the font cannot print: {' '.join(bad)}"
        return None


class Certificate:
    WIDTH = 960
    HEIGHT = 540
    CENTER_X = 480
    MAX_TEXT_WIDTH = 620
    PHOTO_BOX = (807.75, 278.63, 90, 93)
    SESSION_X = 98.25
    SIGN_X = 813.4

    def __init__(self, row, path):
        self.row = row
        self.warnings = []
        self.canvas = canvas.Canvas(str(path), pagesize=(self.WIDTH, self.HEIGHT))
        self.canvas.setTitle(f"SWAYAM Certificate - {row['Name']}")

    def save(self):
        self.draw_frame()
        self.draw_logos()
        self.draw_heading()
        self.draw_details()
        self.draw_marks()
        if Config.SHOW_PHOTO:
            self.draw_photo()
        self.draw_medal()
        if Config.SHOW_QR:
            self.draw_qr()
        self.draw_session()
        self.draw_signature()
        self.draw_footer()
        self.canvas.save()
        return self.warnings

    def draw_frame(self):
        self.canvas.setStrokeColor(Colors.BORDER)
        self.canvas.setLineWidth(2.25)
        self.canvas.rect(16.5, 13.5, 927, 513)
        self.canvas.setFillColor(Colors.BAR)
        self.canvas.rect(18.75, 15.75, 922.5, 33.75, stroke=0, fill=1)

    def draw_logos(self):
        self._image("left_logo.png", 35, 456, 60, 60)
        self._image("national_logo.png", 415, 441.9, 82.4, 82.4)
        self._image("bhu_left_logo.png", 650, 443, 269, 75)

    def draw_heading(self):
        self._text(408.12, "SWAYAM ONLINE COURSE CERTIFICATION", "Sans-Bold", 19.56, Colors.NAVY)
        self._text(387.84, "(Funded by the MoE, Govt. of India)", "Sans-Bold", 12, Colors.GREY)

    def draw_details(self):
        percentage = self.row["Total_Percentage"].rstrip("% ") + "%"
        self._text(349.44, "This Certificate is awarded to", "Serif-Italic", 14.28, Colors.TEXT)
        self._text(323.35, self.row["Name"], "Sans-Bold", 18.72, Colors.DARK)
        self._text(293.93, "for Successfully completing the course", "Serif-Italic", 14.28, Colors.TEXT)
        self._text(268.56, self.row["CourseName"], "Sans-Bold", 18, Colors.DARK)
        self._label_value(237.74, "offered by ", self.row["Course_Coordinator_Name"])
        self._label_value(208.49, "with a consolidated score of ", percentage)

    def draw_marks(self):
        edges = [253.7, 400.2, 496.2, 613.8, 705.6]
        cells = [
            ("Online Assignments", "Serif"),
            (self.row["Internal_Marks"], "Sans-Bold"),
            ("Proctored Exam", "Serif"),
            (self.row["External_Marks"], "Sans-Bold"),
        ]
        self.canvas.setStrokeColor(black)
        self.canvas.setLineWidth(1)
        self.canvas.grid(edges, [163.2, 193.2])
        for left, right, (text, font) in zip(edges, edges[1:], cells):
            self._text(173.35, text, font, 13.56, Colors.TEXT, (left + right) / 2, right - left - 10)

    def draw_photo(self):
        name = self.row["Photo_Name"]
        path = Config.PHOTOS / name
        if name and path.is_file():
            self._cropped_photo(path, *self.PHOTO_BOX)
        else:
            self.warnings.append(f"photo not found: {name or '(empty)'}")
            self._text(321.24, "Candidate Photo", "Sans", 10.56, Colors.GREY, 852.75, 80)
        self._box(*self.PHOTO_BOX)

    def draw_medal(self):
        medal = self.row["Medal"].lower()
        if not medal:
            return
        if (Config.IMAGES / f"{medal}.png").is_file():
            self._image(f"{medal}.png", 822.75, 190.5, 60, 73.5)
        else:
            self.warnings.append(f"medal image not found: images/{medal}.png")

    def draw_qr(self):
        value = self.row["QR_Code"]
        if not value:
            self.warnings.append("QR_Code is empty")
            self._box(63, 101.13, 70.5, 64.5)
            return
        size = 70.5
        drawing = Drawing(size, size)
        drawing.add(QrCodeWidget(value, barLevel="M", barWidth=size, barHeight=size))
        renderPDF.draw(drawing, self.canvas, 63, 99)

    def draw_session(self):
        session = re.sub(r"\s*session$", "", self.row["Session"], flags=re.I)
        weeks = f"({self.row['Weeks']} week course)"
        self._text(85.75, f"{session} Session", "Sans-Bold", 12, Colors.TEXT, self.SESSION_X, 150)
        self._text(71.59, weeks, "Sans", 11.28, Colors.GREY, self.SESSION_X, 150)

    def draw_signature(self):
        self._image("sign_right.png", 761, 120, 105, 24)
        self._text(102.82, Config.SIGN_NAME, "Sans-Bold", 13.56, Colors.DARK, self.SIGN_X, 200)
        self._text(87.38, Config.SIGN_TITLE, "Sans", 12, Colors.TEXT, self.SIGN_X, 200)
        self._text(72.36, Config.SIGN_PLACE, "Sans", 12, Colors.TEXT, self.SIGN_X, 200)

    def draw_footer(self):
        self.canvas.setFillColor(white)
        self.canvas.setFont("Sans-Bold", 13.56)
        self.canvas.drawString(45.77, 29.3, f"Roll No: {self.row['Roll_No']}")
        self.canvas.drawString(523.49, 29.3, f"No. of credits recommendation: {self.row['Credits']}")

    def _text(self, y, text, font, size, color, x=CENTER_X, max_width=MAX_TEXT_WIDTH):
        self._line(y, [(text, font, size, color)], x, max_width)

    def _label_value(self, y, label, value):
        self._line(y, [
            (label, "Serif-Italic", 14.28, Colors.TEXT),
            (value, "Serif-BoldItalic", 15.72, Colors.DARK),
        ], self.CENTER_X, self.MAX_TEXT_WIDTH)

    def _line(self, y, parts, x, max_width):
        width = sum(pdfmetrics.stringWidth(text, font, size) for text, font, size, _ in parts)
        scale = min(1, max_width / width)
        x -= width * scale / 2
        for text, font, size, color in parts:
            self.canvas.setFont(font, size * scale)
            self.canvas.setFillColor(color)
            self.canvas.drawString(x, y, text)
            x += pdfmetrics.stringWidth(text, font, size * scale)

    def _box(self, x, y, width, height):
        self.canvas.setStrokeColor(Colors.BOX)
        self.canvas.setLineWidth(0.75)
        self.canvas.rect(x, y, width, height)

    def _image(self, filename, x, y, width, height):
        image = ImageReader(str(Config.IMAGES / filename))
        self.canvas.drawImage(
            image, x, y, width, height, mask="auto", preserveAspectRatio=True, anchor="c"
        )

    def _cropped_photo(self, path, x, y, width, height):
        image = ImageReader(str(path))
        image_width, image_height = image.getSize()
        scale = max(width / image_width, height / image_height)
        new_width, new_height = image_width * scale, image_height * scale
        self.canvas.saveState()
        clip = self.canvas.beginPath()
        clip.rect(x, y, width, height)
        self.canvas.clipPath(clip, stroke=0)
        self.canvas.drawImage(
            image, x - (new_width - width) / 2, y - (new_height - height) * 0.9,
            new_width, new_height, mask="auto",
        )
        self.canvas.restoreState()


class CertificateGenerator:
    def __init__(self, data_file, output):
        self.data = StudentData(data_file)
        self.output = output
        self.used_names = set()

    def run(self):
        Config.load_fonts()
        rows = self.data.read()
        self.output.mkdir(parents=True, exist_ok=True)
        made = sum(self.make_one(number, row) for number, row in rows)
        print(f"\n{made} of {len(rows)} certificates made in {self.output}")
        return made == len(rows)

    def make_one(self, number, row):
        problem = self.data.find_problem(row)
        if problem:
            print(f"SKIPPED row {number}: {problem}")
            return False
        path = self.output / f"{self._file_name(number, row)}.pdf"
        warnings = Certificate(row, path).save()
        print(f"OK {path.name}")
        for warning in warnings:
            print(f"   warning: {warning}")
        return True

    def _file_name(self, number, row):
        name = re.sub(r"[^\w-]+", "_", f"{row['Roll_No']}_{row['CourseName'][:60]}").strip("_")
        if name.lower() in self.used_names:
            name += f"_row{number}"
        self.used_names.add(name.lower())
        return name


def parse_args():
    parser = argparse.ArgumentParser(description="Make SWAYAM certificates")
    parser.add_argument("data", nargs="?", type=Path, default=Config.DATA_FILE, help="CSV or XLSX file")
    parser.add_argument("-o", "--output", type=Path, default=Config.OUTPUT, help="output folder")
    return parser.parse_args()


def main():
    args = parse_args()
    if not args.data.is_file():
        sys.exit(f"Data file not found: {args.data}")
    if not CertificateGenerator(args.data, args.output).run():
        sys.exit(1)


if __name__ == "__main__":
    main()
