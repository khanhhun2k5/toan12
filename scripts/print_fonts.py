"""Chuyển font in đề từ nét CFF (.otf, .woff2) sang nét TrueType (.woff2).

Chrome nhúng font CFF vào PDF thành "Type 3": chữ dày, lem khi xem trên màn hình. Font TrueType được nhúng
đúng loại nên bản in và PDF đều sắc nét như font mặc định của KaTeX.

    pip install fonttools brotli
    python scripts/print_fonts.py <thư mục font gốc> frontend/src/assets/print-fonts

Tên tệp có "-math" là font công thức: chỉ giữ kí hiệu toán và chỉnh cỡ dấu tích phân, tổng.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable

MAX_ERR = 0.4  # sai số nét, theo phần nghìn cỡ chữ
# Latinh, tiếng Việt, Hy Lạp, dấu câu, kí hiệu dạng chữ, mũi tên, toán tử, dấu ngoặc, chữ cái toán
MATH_RANGES = [(0x20, 0x17F), (0x1A0, 0x1B0), (0x2C6, 0x2DD), (0x300, 0x338), (0x370, 0x3FF), (0x1E00, 0x1EFF),
               (0x2000, 0x20FF), (0x2100, 0x214F), (0x2190, 0x22FF), (0x2308, 0x230B), (0x2320, 0x2321), (0x239B, 0x23E1),
               (0x25A0, 0x25FF), (0x2660, 0x2667), (0x27C0, 0x27EF), (0x27F0, 0x27FF), (0x2900, 0x2AFF), (0x1D400, 0x1D7FF)]
# Dấu tích phân ở công thức lớn cao khoảng 2,2 lần cỡ chữ, bằng LaTeX
DISPLAY_OPERATOR = {"pagella-math": 2200, "termes-math": 2200}


def to_truetype(font: TTFont) -> None:
    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    glyf = newTable("glyf")
    glyf.glyphOrder, glyf.glyphs = order, {}
    for name in order:
        pen = TTGlyphPen(None)
        glyphs[name].draw(Cu2QuPen(pen, MAX_ERR * font["head"].unitsPerEm / 1000, reverse_direction=True))
        glyf.glyphs[name] = pen.glyph()
    font["loca"], font["glyf"] = newTable("loca"), glyf
    hmtx = font["hmtx"]
    for name in order:
        g = glyf[name]
        g.recalcBounds(glyf)
        hmtx[name] = (hmtx[name][0], getattr(g, "xMin", 0))
    maxp = newTable("maxp")
    maxp.tableVersion, maxp.numGlyphs = 0x00010000, len(order)
    for key in ("maxZones", "maxTwilightPoints", "maxStorage", "maxFunctionDefs", "maxInstructionDefs", "maxStackElements", "maxSizeOfInstructions", "maxPoints", "maxContours", "maxCompositePoints", "maxCompositeContours", "maxComponentElements", "maxComponentDepth"):
        setattr(maxp, key, 1 if key == "maxZones" else 0)
    font["maxp"] = maxp
    font["post"].formatType = 3.0
    for tag in ("CFF ", "VORG", "FFTM", "DSIG"):
        if tag in font:
            del font[tag]
    font.sfntVersion = "\000\001\000\000"


def rename(font: TTFont) -> None:
    """Giấy phép GUST và OFL: bản đã sửa phải mang tên khác bản gốc"""
    name = font["name"]
    family = name.getDebugName(1) or "Font"
    style = name.getDebugName(2) or "Regular"
    new = f"Toan12 {family}"
    for rec in list(name.names):
        if rec.nameID in (1, 3, 4, 6, 16, 17, 18, 21, 22, 25):
            name.removeNames(nameID=rec.nameID)
    for nid, value in ((1, new), (3, f"{new} {style}, TrueType"), (4, f"{new} {style}"), (6, f"{new}-{style}".replace(" ", ""))):
        name.setName(value, nid, 3, 1, 0x409)


def build(src: Path, out: Path) -> str:
    font = TTFont(src)
    key = src.stem
    if key.endswith("-math"):
        opts = subset.Options(layout_features=["*"], name_IDs=["*"], notdef_outline=True, glyph_names=True, recalc_bounds=True)
        opts.drop_tables = [t for t in opts.drop_tables if t != "MATH"]
        cut = subset.Subsetter(opts)
        cut.populate(unicodes=[u for a, b in MATH_RANGES for u in range(a, b + 1)])
        cut.subset(font)
        if key in DISPLAY_OPERATOR:
            font["MATH"].table.MathConstants.DisplayOperatorMinHeight = DISPLAY_OPERATOR[key]
    to_truetype(font)
    rename(font)
    font.flavor = "woff2"
    target = out / f"{key}.woff2"
    font.save(target)
    return f"{target.name}: {target.stat().st_size // 1024} KB, {len(font.getGlyphOrder())} nét chữ"


if __name__ == "__main__":
    src_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    files = sorted(p for p in src_dir.iterdir() if p.suffix in (".otf", ".woff2"))
    with ProcessPoolExecutor(max_workers=6) as pool:
        for line in pool.map(build, files, [out_dir] * len(files)):
            print(line)
