"""Cuts team logos into die-cut stickers with a white border that follows each logo's shape.

Usage: python scripts/stickers.py <folder with <league>/<id>.png> stickers
Needs: pillow, numpy, scipy.
"""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, distance_transform_edt as edt

OUT = 384            # final size in pixels
S = 2                # work at twice the size for smooth edges
BORDER = 17 * S      # width of the white border
SMOOTH = 15 * S      # rounds off tight corners in the cut line
AREA = 0.50          # share of the canvas that each logo's shape should cover
ROOM = 2 * (BORDER + 3 * S)


def cut(job):
    src, dst = job
    logo = Image.open(src).convert("RGBA")
    logo = logo.crop(logo.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox())
    solid = binary_fill_holes(np.asarray(logo.getchannel("A")) > 100).sum()
    size = OUT * S
    # Equal visual weight: scale by area, then limit the longest side.
    scale = min((AREA * size * size / solid) ** 0.5, (size - ROOM) / max(logo.size))
    logo = logo.resize([round(v * scale) for v in logo.size], Image.LANCZOS)
    art = Image.new("RGBA", (size, size))
    art.paste(logo, ((size - logo.width) // 2, (size - logo.height) // 2))

    shape = np.pad(np.asarray(art.getchannel("A")) > 100, SMOOTH + 4)
    grown = binary_fill_holes(edt(~shape) <= BORDER + SMOOTH)
    inside = edt(grown)[SMOOTH + 4:-SMOOTH - 4, SMOOTH + 4:-SMOOTH - 4] - SMOOTH
    base = np.zeros((size, size, 4), np.uint8)
    # A hairline of cool grey at the cut keeps the white border crisp on any color.
    grey = np.clip(1 - inside / (2.2 * S), 0, 1)[..., None]
    base[..., :3] = 255 - grey * np.array([52, 46, 34])
    base[..., 3] = np.clip(inside + 0.5, 0, 1) * 255
    out = Image.alpha_composite(Image.fromarray(base, "RGBA"), art).resize((OUT, OUT), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst, "WEBP", quality=88, method=6)
    return dst.stat().st_size


if __name__ == "__main__":
    source, target = Path(sys.argv[1]), Path(sys.argv[2])
    jobs = [(p, target / p.parent.name / f"{p.stem}.webp") for p in sorted(source.glob("*/*.png"))]
    with Pool(4) as pool:
        sizes = pool.map(cut, jobs)
    print(len(sizes), "stickers,", sum(sizes) // 1024, "KB, largest", max(sizes) // 1024, "KB")
