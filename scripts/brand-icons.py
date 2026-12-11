"""Draws the app icons from the brand mark (wattprint-nextjs/apps/dashboard/app/icon.svg, 24-unit grid).

Run: python scripts/brand-icons.py. Colours: docs/design-system/DESIGN.md (primary #0A9B54, light and dark background).
"""
from PIL import Image, ImageDraw

EMERALD = (10, 155, 84, 255)
INK = (38, 38, 38, 255)
INK_DARK = (237, 237, 237, 255)
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)
SS = 4  # supersampling for smooth edges


def mark(size, scale, ink, dots, background=CLEAR):
    """The house outline and three device dots, `scale` = share of the canvas the 24-unit grid spans."""
    big = size * SS
    img = Image.new('RGBA', (big, big), background)
    d = ImageDraw.Draw(img)
    unit = big * scale / 24
    off = (big - unit * 24) / 2
    p = lambda x, y: (off + x * unit, off + y * unit)
    w = 2 * unit
    lines = [[(4, 18.2), (4, 11.5), (12, 4.5), (20, 11.5), (20, 18.2)], [(12, 9), (12, 18.2)]]
    for line in lines:
        pts = [p(*q) for q in line]
        d.line(pts, fill=ink, width=round(w), joint='curve')
        for x, y in pts:
            d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=ink)
    for cx in (4, 12, 20):
        x, y = p(cx, 20)
        r = 1.6 * unit
        d.ellipse([x - r, y - r, x + r, y + r], fill=dots)
    return img.resize((size, size), Image.LANCZOS)


out = 'assets/images/'
mark(1024, 0.62, WHITE, WHITE, EMERALD).save(out + 'icon.png')
# Adaptive icon: the launcher masks to the centre 66%, so the mark stays inside it.
mark(1024, 0.42, WHITE, WHITE).save(out + 'android-icon-foreground.png')
Image.new('RGBA', (1024, 1024), EMERALD).save(out + 'android-icon-background.png')
mark(1024, 0.42, WHITE, WHITE).save(out + 'android-icon-monochrome.png')
mark(512, 0.9, INK, EMERALD).save(out + 'splash-icon.png')
mark(512, 0.9, INK_DARK, EMERALD).save(out + 'splash-icon-dark.png')
# Android tints the status-bar icon itself: white on transparent.
mark(96, 0.9, WHITE, WHITE).save(out + 'notification-icon.png')
