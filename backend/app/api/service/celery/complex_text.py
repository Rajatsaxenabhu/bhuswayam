import re
from functools import lru_cache
from pathlib import Path

import uharfbuzz as hb

_DEVANAGARI = r"\u0900-\u097F\u1CD0-\u1CFF\uA8E0-\uA8FF\u200C\u200D"
_ARABIC = r"\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFC"
SPLIT = re.compile(rf"([{_DEVANAGARI}]+(?: +[{_DEVANAGARI}]+)*|[{_ARABIC}]+(?: +[{_ARABIC}]+)*)")
_IS_ARABIC = re.compile(rf"[{_ARABIC}]")


def fit(text: str, size: float) -> float:
    return size * 0.82 if _IS_ARABIC.search(text) else size


def choose_font(text: str, bold: bool, find) -> tuple[Path, int]:
    weight = 700 if bold else 400
    if _IS_ARABIC.search(text):
        return find("NotoNastaliqUrdu.ttf"), weight
    mangal = find("mangalb.ttf" if bold else "mangal.ttf")
    if _covers(mangal, weight, text):
        return mangal, weight
    return find("NotoSerifDevanagari.ttf"), weight


class _PathPen:
    def __init__(self, path, x, y, scale):
        self.path, self.x, self.y, self.scale = path, x, y, scale
        self.current = (0, 0)

    def _point(self, point):
        return self.x + point[0] * self.scale, self.y + point[1] * self.scale

    def moveTo(self, point):
        self.current = self._point(point)
        self.path.moveTo(*self.current)

    def lineTo(self, point):
        self.current = self._point(point)
        self.path.lineTo(*self.current)

    def curveTo(self, first, second, end):
        self.current = self._point(end)
        self.path.curveTo(*self._point(first), *self._point(second), *self.current)

    def qCurveTo(self, *points):
        *controls, end = points
        for index, control in enumerate(controls):
            following = controls[index + 1] if index + 1 < len(controls) else None
            target = end if following is None else ((control[0] + following[0]) / 2, (control[1] + following[1]) / 2)
            (x0, y0), (qx, qy), (x1, y1) = self.current, self._point(control), self._point(target)
            self.path.curveTo(
                x0 + (qx - x0) * 2 / 3, y0 + (qy - y0) * 2 / 3,
                x1 + (qx - x1) * 2 / 3, y1 + (qy - y1) * 2 / 3,
                x1, y1,
            )
            self.current = (x1, y1)

    def closePath(self):
        self.path.close()

    def endPath(self):
        pass


@lru_cache
def _font(path: Path, weight: int):
    face = hb.Face(hb.Blob.from_file_path(str(path)))
    font = hb.Font(face)
    font.set_variations({"wght": weight})
    return font, face.upem


def _shape(text: str, typeface: tuple[Path, int]):
    font, upem = _font(*typeface)
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(font, buffer)
    return font, upem, buffer


def _covers(path: Path, weight: int, text: str) -> bool:
    _, _, buffer = _shape(text, (path, weight))
    return all(glyph.codepoint for glyph in buffer.glyph_infos)


def width(text: str, typeface: tuple[Path, int], size: float) -> float:
    _, upem, buffer = _shape(text, typeface)
    return sum(position.x_advance for position in buffer.glyph_positions) * size / upem


def draw(page, x: float, y: float, text: str, typeface: tuple[Path, int], size: float):
    font, upem, buffer = _shape(text, typeface)
    scale = size / upem
    path = page.beginPath()
    for glyph, position in zip(buffer.glyph_infos, buffer.glyph_positions):
        pen = _PathPen(path, x + position.x_offset * scale, y + position.y_offset * scale, scale)
        font.draw_glyph_with_pen(glyph.codepoint, pen)
        x += position.x_advance * scale
    page.drawPath(path, stroke=0, fill=1, fillMode=1)
