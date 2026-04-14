#!/usr/bin/env python3
"""
Generates minimal placeholder PNG icons for the Chrome extension.
Run this once: python generate_icons.py
Requires: pip install Pillow
"""
import os

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    print("Installing Pillow...")
    os.system("pip install Pillow")
    from PIL import Image, ImageDraw

os.makedirs("chrome-extension/icons", exist_ok=True)

for size in [16, 48, 128]:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Draw a rounded red circle background (Moroccan red)
    margin = size // 10
    draw.ellipse(
        [margin, margin, size - margin, size - margin],
        fill=(196, 30, 58, 255)   # Moroccan flag red
    )

    # Draw a small white star in center
    cx, cy = size // 2, size // 2
    r = size // 5
    # Simplified: just fill white in center for visibility
    if size >= 48:
        sr = size // 6
        draw.ellipse(
            [cx - sr, cy - sr, cx + sr, cy + sr],
            fill=(255, 255, 255, 255)
        )

    img.save(f"chrome-extension/icons/icon{size}.png")
    print(f"✅ Created icon{size}.png")

print("\nIcons created in chrome-extension/icons/")
