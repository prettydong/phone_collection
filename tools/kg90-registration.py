#!/usr/bin/env python3
"""Recompute KG90 touch symbol registration from saved comparison screenshots.

Requires Python 3.8+ and the standard library. Add --points to display each
offset. These readings are historical and do not change on model edits.

Read both panes at 100% zoom. Subtract the average of green and blue from
red (8-bit RGB). Take pixels above 54, keeping 8-connected components of
at least 4 pixels. Order the nine centroids top-to-bottom, left-to-right.
Coordinates start from each pane's upper-left. The full displayed photo
width includes white margins beyond the viewport. The product picture
shows a handset only about 94 pixels wide, so subpixel errors in centroid
placement are sensitive to compression, glow and resampling.
"""

import argparse
from math import sqrt


LABELS = ("左软键", "上", "右软键", "左", "OK", "右", "接听", "下", "C")
# Stage, photo width in CSS pixels, photo centroids, model centroids.
SAMPLES = (
    (
        "定位前 1250 × 957", 1522.375,
        (
            (190.358, 357.896), (254.535, 355.628), (319.181, 357.254),
            (201.273, 398.143), (253.938, 397.962), (308.093, 398.279),
            (191.276, 435.994), (255.272, 438.728), (320.558, 434.834),
        ),
        (
            (191.5, 360.98), (253.338, 361.837), (315.0, 360.96),
            (201.279, 401.691), (252.844, 401.737), (305.423, 401.803),
            (192.351, 442.548), (253.299, 441.909), (313.473, 442.544),
        ),
    ),
    (
        "定位后 1250 × 957", 1522.375,
        (
            (190.285, 367.424), (254.523, 365.512), (319.139, 367.051),
            (201.256, 407.808), (253.843, 407.675), (308.122, 407.89),
            (191.195, 445.698), (255.364, 448.584), (320.563, 444.5),
        ),
        (
            (190.061, 367.435), (254.361, 365.625), (318.814, 367.458),
            (201.462, 407.092), (253.514, 407.142), (307.446, 407.092),
            (191.115, 446.47), (254.536, 448.754), (320.231, 445.462),
        ),
    ),
    (
        "宽屏 1620 × 820", 1198.78,
        (
            (201.805, 299.013), (252.577, 297.404), (303.5, 298.6),
            (210.622, 331.0), (252.137, 330.549), (294.481, 330.907),
            (202.667, 360.781), (253.0, 362.872), (304.562, 359.657),
        ),
        (
            (202.0, 298.5), (252.5, 297.0), (303.0, 298.5),
            (210.698, 329.814), (251.702, 329.84), (294.095, 329.905),
            (202.568, 360.768), (252.37, 362.457), (304.117, 359.964),
        ),
    ),
    (
        "窄屏 390 × 844", 1234,
        (
            (37.352, 338.318), (89.704, 336.407), (141.923, 337.615),
            (46.255, 370.667), (89.038, 370.558), (132.759, 370.948),
            (38.124, 401.638), (90.0, 403.918), (143.068, 400.525),
        ),
        (
            (38.0, 337.896), (89.708, 336.438), (141.5, 337.842),
            (46.889, 370.178), (89.079, 369.891), (132.444, 370.222),
            (38.684, 401.925), (89.646, 403.833), (142.561, 401.035),
        ),
    ),
)


def main():
    parser = argparse.ArgumentParser(description="复算 KG90 红键中心对照误差。")
    parser.add_argument("--points", action="store_true", help="逐点列出横纵偏差")
    args = parser.parse_args()
    print("单位为原图像素，正值向右、向下。")
    for name, width, photo, model in SAMPLES:
        if len(photo) != len(LABELS) or len(model) != len(LABELS):
            raise ValueError("Expected nine symbol centroids in each pane")
        scale = 750 / width
        errors = [
            ((u - x) * scale, (v - y) * scale)
            for (u, v), (x, y) in zip(model, photo)
        ]
        rms = sqrt(sum(dx * dx + dy * dy for dx, dy in errors) / len(errors))
        print(f"{name}  RMS {rms:.3f}")
        if args.points:
            for symbol, (dx, dy) in zip(LABELS, errors):
                print(f"    {symbol}\t{dx:+6.2f}\t{dy:+6.2f}")


if __name__ == "__main__":
    main()
