#!/usr/bin/env python3
"""Put a product photograph on the page colour of the site.

The studio backdrop of the photograph is re-lit to the page colour (ivory
#F8F5EF by default). The product is not touched, and the shadow it casts on
the backdrop is kept. The result is a square in the page colour with the
product in the middle: the theme crops it to 4:5, 3:4 or a square.

    python3 tools/photo_ground.py SOURCE OUT.jpg [--size 1254] [--colour F8F5EF] [--share 0.70]

    SOURCE    a photograph of one product on a plain, light backdrop
    OUT.jpg   where to write the square
    --size    side of the square in pixels (default: the scale of the source)
    --colour  page colour, six hex digits
    --share   width of the product in the square (0.70 is 87.5 % of a 4:5 card)

It needs Pillow, NumPy and OpenCV (pip install pillow numpy opencv-python-headless).
It suits a plain backdrop lighter than the product. Look at the result before
publishing it: a product that is itself the colour of the backdrop would be
eaten into.
"""
import argparse
import io
import sys

import cv2
import numpy as np
from PIL import Image

LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)


def to_linear(s):
    return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4).astype(np.float32)


def to_srgb(l):
    l = np.clip(l, 0, 1)
    return np.where(l <= 0.0031308, l * 12.92, 1.055 * l ** (1 / 2.4) - 0.055).astype(np.float32)


def smoothstep(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def disc(k):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))


def chroma(x):
    return x / (x.sum(-1, keepdims=True) + 1e-6)


def relight(path, ground8):
    """Return the photograph with its backdrop brought to ground8, and the box of the product."""
    rgb = np.asarray(Image.open(path).convert('RGB'), np.float32) / 255
    h, w = rgb.shape[:2]
    lin = to_linear(rgb)
    ground = to_linear(ground8 / 255)

    # First guess of the backdrop: the median of a frame along the borders.
    f = max(8, int(0.03 * min(h, w)))
    frame = np.concatenate([lin[:f].reshape(-1, 3), lin[-f:].reshape(-1, 3), lin[:, :f].reshape(-1, 3), lin[:, -f:].reshape(-1, 3)])
    b0 = np.median(frame, axis=0)
    far = ((np.linalg.norm(chroma(lin) - chroma(b0), axis=-1) < 0.02) & ((lin @ LUMA) / (b0 @ LUMA) > 0.9)).astype(np.uint8)
    far = cv2.erode(far, disc(41), borderType=cv2.BORDER_REPLICATE) > 0

    # The backdrop as a smooth surface (second degree), fitted on what is far from the product and not in shadow.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xn, yn = xx / w - 0.5, yy / h - 0.5
    A = np.stack([np.ones_like(xn), xn, yn, xn * xn, xn * yn, yn * yn], -1).reshape(-1, 6)
    flat = lin.reshape(-1, 3)
    sel = far.ravel().copy()
    rng = np.random.default_rng(0)
    for _ in range(4):
        idx = np.flatnonzero(sel)
        if len(idx) > 250000:
            idx = rng.choice(idx, 250000, replace=False)
        coef = [np.linalg.lstsq(A[idx], flat[idx, c], rcond=None)[0] for c in range(3)]
        B = np.stack([A @ c for c in coef], -1)
        ratio = (flat @ LUMA) / (B @ LUMA)
        sel = far.ravel() & (ratio > 0.985) & (ratio < 1.015)
    B = B.reshape(h, w, 3).astype(np.float32)

    # What is backdrop: close to its colour, reaching a border, or a large opening (between the handles of a bag).
    cd = np.linalg.norm(chroma(lin) - chroma(B), axis=-1)
    t = (lin @ LUMA) / (B @ LUMA)
    hard = ((cd < 0.05) & (t > 0.2)).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(hard, connectivity=4)
    keep = np.zeros(n, bool)
    keep[np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))] = True
    keep |= stats[:, cv2.CC_STAT_AREA] > 0.01 * h * w
    keep[0] = False
    backdrop = keep[lab]

    # Re-light: the backdrop is multiplied towards the page colour, so a shadow stays a shadow.
    gate = cv2.GaussianBlur(cv2.dilate(backdrop.astype(np.float32), disc(7)), (0, 0), 1.2)
    wgt = np.clip(gate, 0, 1) * (1 - smoothstep(0.03, 0.06, cd)) * smoothstep(0.03, 0.12, t)
    out = lin * (1 + wgt[..., None] * (ground / B - 1))
    clean = wgt * smoothstep(0.97, 0.99, (lin / B).mean(-1))
    out = out * (1 - clean[..., None]) + ground * clean[..., None]

    # Whatever still reaches a border (a shadow cut by the frame) fades to the page colour over the last pixels.
    d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy))
    ramp = smoothstep(0, 36, d)
    k = (backdrop.astype(np.float32) * (1 - ramp))[..., None]
    out = out * (1 - k) + ground * k

    res = np.rint(to_srgb(out) * 255).astype(np.uint8)
    res[(clean > 0.999) | (backdrop & (ramp < 0.001))] = ground8.astype(np.uint8)
    # Faint leftovers of the backdrop (a level or two) are brought to the page colour; real shadows are deeper and stay.
    dv = np.abs(res.astype(np.float32) - ground8).max(-1)
    kk = (backdrop.astype(np.float32) * (1 - smoothstep(2.0, 7.0, dv)))[..., None]
    res = np.rint(res * (1 - kk) + ground8 * kk).astype(np.uint8)

    product = cv2.morphologyEx((~backdrop).astype(np.uint8), cv2.MORPH_OPEN, disc(5))
    _, _, st, _ = cv2.connectedComponentsWithStats(product, connectivity=8)
    if len(st) < 2:
        sys.exit('no product found: the photograph looks like a plain backdrop')
    box = tuple(int(v) for v in st[1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])), :4])
    return res, box


def square(res, box, ground8, share):
    """A square in the page colour, the product centred; nothing that is not the page colour is cut by a 4:5 crop."""
    h, w = res.shape[:2]
    x, y, bw, bh = box
    cx, cy = x + bw // 2, y + bh // 2
    ink = np.abs(res.astype(int) - ground8.astype(int)).max(-1) > 1
    cols, rows = np.flatnonzero(ink.any(0)), np.flatnonzero(ink.any(1))
    half = max(cx - cols[0], cols[-1] - cx) + 10
    side = max(int(round(bw / share)), int(np.ceil(2 * half / 0.8)), 2 * max(cy - rows[0], rows[-1] - cy) + 40)
    side += side % 2
    canvas = np.empty((side, side, 3), np.uint8)
    canvas[:] = ground8.astype(np.uint8)
    ox, oy = side // 2 - cx, side // 2 - cy
    sx0, sy0, dx0, dy0 = max(0, -ox), max(0, -oy), max(0, ox), max(0, oy)
    cw, ch = min(w - sx0, side - dx0), min(h - sy0, side - dy0)
    canvas[dy0:dy0 + ch, dx0:dx0 + cw] = res[sy0:sy0 + ch, sx0:sx0 + cw]
    return Image.fromarray(canvas)


def save_jpeg(im, path, ground8):
    """Write the JPEG whose flat ground decodes closest to the page colour."""
    best = None
    for q in (90, 91, 89, 92, 88, 93):
        b = io.BytesIO()
        im.save(b, 'JPEG', quality=q, subsampling=0, optimize=True, progressive=True)
        d = np.asarray(Image.open(io.BytesIO(b.getvalue())).convert('RGB')).astype(int)
        ring = np.concatenate([d[:40].reshape(-1, 3), d[-40:].reshape(-1, 3)])
        off = int(np.abs(ring - ground8.astype(int)).max())
        if best is None or off < best[0]:
            best = (off, q, b.getvalue())
        if off == 0:
            break
    with open(path, 'wb') as fh:
        fh.write(best[2])
    return best[0], best[1], len(best[2])


def main():
    ap = argparse.ArgumentParser(description='Put a product photograph on the page colour of the site.')
    ap.add_argument('source')
    ap.add_argument('out')
    ap.add_argument('--size', type=int, default=0)
    ap.add_argument('--colour', default='F8F5EF')
    ap.add_argument('--share', type=float, default=0.70)
    a = ap.parse_args()
    hexa = a.colour.lstrip('#')
    if len(hexa) != 6:
        sys.exit('--colour takes six hex digits, for example F8F5EF')
    ground8 = np.array([int(hexa[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
    res, box = relight(a.source, ground8)
    im = square(res, box, ground8, a.share)
    native = im.size[0]
    if a.size:
        im = im.resize((a.size, a.size), Image.LANCZOS)
    off, q, size = save_jpeg(im, a.out, ground8)
    print(f'{a.out}: {im.size[0]} x {im.size[1]} px (native {native}), product {100 * box[2] / (0.8 * native):.1f} % of a 4:5 card width, '
          f'ground within {off} level(s) of #{hexa.upper()}, quality {q}, {size // 1024} KB')


if __name__ == '__main__':
    main()
