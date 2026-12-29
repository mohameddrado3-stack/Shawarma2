#!/usr/bin/env python3
"""Generates every launcher / PWA / splash image for Shawarma from one recipe.

Run:  python3 scripts/make-icons.py       (needs Pillow)

Concept: the app is a snow globe you step into - a frozen little world holding
one crystal and one warm light. Everything is drawn at 4x and downsampled, so
the globe silhouette still reads cleanly at 48px.
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 4

INK_TOP = (8, 14, 42)
INK_BOT = (16, 50, 74)
GLOW = (120, 205, 240)
FROST = (240, 250, 255)
ICE = (178, 228, 248)
GOLD = (252, 220, 158)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def vgrad(size, top, bottom, gamma=1.0):
    img = Image.new("RGB", (1, size), top)
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.point((0, y), lerp(top, bottom, (y / max(1, size - 1)) ** gamma))
    return img.resize((size, size), Image.BILINEAR)


def soft_light(n, cx, cy, rx, ry, steps=36, blur=0.05):
    lay = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(lay)
    for i in range(steps, 0, -1):
        f = i / steps
        d.ellipse([cx - rx * f, cy - ry * f, cx + rx * f, cy + ry * f], fill=int(255 * (1 - f) ** 2))
    return lay.filter(ImageFilter.GaussianBlur(rx * blur))


def build(n, pad, globe_scale=0.74, pedestal=True):
    """The icon art at n px, with `pad` of the canvas as margin."""
    base = vgrad(n, INK_TOP, INK_BOT, 1.15).convert("RGBA")
    R = n * (0.5 - pad) * globe_scale
    cx, cy = n / 2, n * 0.465

    # ambient halo behind the glass
    halo = soft_light(n, cx, cy - R * 0.1, R * 1.5, R * 1.5)
    base = Image.composite(Image.new("RGB", (n, n), GLOW), base, halo.point(lambda v: int(v * 0.55)))

    # ---- pedestal (icon only: at splash size the stand reads as a stray bar) ----
    if pedestal:
      pw_top, pw_bot, ph = R * 0.62, R * 0.80, R * 0.34
      py = cy + R * 0.90
      ped = Image.new("RGBA", (n, n), (0, 0, 0, 0))
      pd = ImageDraw.Draw(ped)
      pd.polygon([(cx - pw_top, py), (cx + pw_top, py), (cx + pw_bot, py + ph), (cx - pw_bot, py + ph)],
                 fill=(11, 19, 46, 255))
      pd.rounded_rectangle([cx - pw_bot, py + ph - R * 0.05, cx + pw_bot, py + ph],
                           radius=R * 0.05, fill=(11, 19, 46, 255))
      pd.polygon([(cx - pw_top * 0.99, py + R * 0.012), (cx + pw_top * 0.99, py + R * 0.012),
                  (cx + pw_top * 1.02, py + R * 0.055), (cx - pw_top * 1.02, py + R * 0.055)],
                 fill=GOLD + (235,))
      base = Image.alpha_composite(base, ped)

    # ---- glass body: vertical gradient clipped to a circle ----
    body = vgrad(n, (54, 148, 190), (6, 24, 48), 1.25).convert("RGBA")
    m = Image.new("L", (n, n), 0)
    ImageDraw.Draw(m).ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
    base.paste(body, (0, 0), m)

    floor = soft_light(n, cx, cy + R * 0.55, R * 0.85, R * 0.55)
    base = Image.composite(Image.new("RGB", (n, n), (110, 205, 230)), base,
                           floor.point(lambda v: int(v * 0.16)))

    # ---- snow drift ----
    drift = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(drift).ellipse([cx - R * 0.95, cy + R * 0.30, cx + R * 0.95, cy + R * 1.9],
                                  fill=FROST + (105,))
    drift = drift.filter(ImageFilter.GaussianBlur(R * 0.10))
    dm = Image.new("L", (n, n), 0)
    ImageDraw.Draw(dm).ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
    drift.putalpha(Image.composite(drift.getchannel("A"), Image.new("L", (n, n), 0), dm))
    base = Image.alpha_composite(base, drift)

    # ---- snow ----
    random.seed(11)
    snow = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    sd = ImageDraw.Draw(snow)
    for _ in range(30):
        ang = random.uniform(0, math.tau)
        rr = random.uniform(0, R * 0.86)
        px, py2 = cx + math.cos(ang) * rr, cy + math.sin(ang) * rr * 0.94
        sr = random.uniform(R * 0.014, R * 0.038)
        sd.ellipse([px - sr, py2 - sr, px + sr, py2 + sr], fill=(255, 255, 255, random.randint(140, 235)))
    base = Image.alpha_composite(base, snow)

    # ---- crystal ----
    def crystal(rad, color, width):
        layer = Image.new("RGBA", (n, n), (0, 0, 0, 0))
        cd = ImageDraw.Draw(layer)
        for k in range(6):
            ang = math.radians(-90 + k * 60)
            ux, uy = math.cos(ang), math.sin(ang)
            cd.line([cx, cy, cx + ux * rad, cy + uy * rad], fill=color, width=width)
            for frac, length, spread in ((0.42, 0.30, 52), (0.72, 0.19, 50)):
                bx, by = cx + ux * rad * frac, cy + uy * rad * frac
                for s in (-1, 1):
                    ba = ang + math.radians(spread * s)
                    cd.line([bx, by, bx + math.cos(ba) * rad * length, by + math.sin(ba) * rad * length],
                            fill=color, width=max(2, int(width * 0.82)))
        return layer

    cr = crystal(R * 0.50, FROST + (255,), max(5, int(R * 0.050)))
    glow = cr.filter(ImageFilter.GaussianBlur(R * 0.030)).point(lambda v: int(v * 0.55))
    base = Image.alpha_composite(base, glow)
    base = Image.alpha_composite(base, cr)

    # ---- the warm light ----
    sp = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    sd2 = ImageDraw.Draw(sp)
    sr0 = R * 0.17
    pts = []
    for i in range(8):
        ang = math.radians(i * 45 - 90)
        rr = sr0 if i % 2 == 0 else sr0 * 0.16
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    sd2.polygon(pts, fill=GOLD + (255,))
    base = Image.alpha_composite(base, sp.filter(ImageFilter.GaussianBlur(R * 0.035)))
    base = Image.alpha_composite(base, sp)

    # ---- rim + specular ----
    rim = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(rim).ellipse([cx - R, cy - R, cx + R, cy + R],
                                outline=(210, 244, 255, 120), width=max(2, int(R * 0.026)))
    base = Image.alpha_composite(base, rim)

    spec = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(spec).ellipse([cx - R * 0.62, cy - R * 0.76, cx - R * 0.14, cy - R * 0.34],
                                 fill=(255, 255, 255, 95))
    base = Image.alpha_composite(base, spec.filter(ImageFilter.GaussianBlur(R * 0.10)))

    dot = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    ImageDraw.Draw(dot).ellipse([cx - R * 0.50, cy - R * 0.66, cx - R * 0.38, cy - R * 0.54],
                                fill=(255, 255, 255, 190))
    base = Image.alpha_composite(base, dot.filter(ImageFilter.GaussianBlur(R * 0.02)))
    return base


def rounded(img, size, radius_frac):
    n = img.size[0]
    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, n - 1, n - 1], radius=int(n * radius_frac), fill=255)
    out = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out.resize((size, size), Image.LANCZOS)


def save(img, relpath):
    path = os.path.join(ROOT, relpath)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    print("wrote", relpath, img.size)


def main():
    # PWA + favicons, rounded so every platform's own mask agrees with ours
    for size in (512, 192):
        save(rounded(build(size * S, 0.055), size, 0.225), f"public/assets/icons/app-icon-{size}.png")
    # maskable: full bleed, art inside the 80% safe zone
    for size in (512, 192):
        save(build(size * S, 0.115).resize((size, size), Image.LANCZOS),
             f"public/assets/icons/app-icon-maskable-{size}.png")
    # iOS applies its own mask, so no transparent corners
    save(build(180 * S, 0.075).resize((180, 180), Image.LANCZOS), "public/assets/icons/apple-touch-icon.png")

    fav = rounded(build(256 * S, 0.06), 256, 0.20)
    fav.save(os.path.join(ROOT, "public/favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    print("wrote public/favicon.ico [16,32,48,64]")

    # Capacitor / @capacitor/assets sources
    save(rounded(build(1024 * S, 0.055), 1024, 0.225), "resources/icon.png")
    save(rounded(build(1024 * S, 0.115), 1024, 0.225), "resources/icon-foreground.png")
    save(Image.new("RGBA", (1024, 1024), INK_BOT + (255,)), "resources/icon-background.png")
    save(build(2732, 0.06, 0.66, pedestal=False).convert("RGB"), "resources/splash.png")
    save(build(2732, 0.06, 0.62, pedestal=False).convert("RGB"), "resources/splash-dark.png")


if __name__ == "__main__":
    main()
