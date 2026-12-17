#!/usr/bin/env python3
"""Recalculate the two Nokia 5300 photo alignments. Python 3.8+, no packages.

    python3 tools/5300-registration.py
    python3 tools/5300-registration.py --points

The numbers below are observations of three stages at a fixed viewport.
This script recomputes their residuals. It does not read the current model.
For new observations use a 1250 x 957 CSS-pixel viewport, classic red,
and the two comparison tabs at 100%. Keep the closed LCD unpowered.
Capture .compare-layout including both headings (1028 x 665). The model
column starts at x=521, including the 14-pixel gutter. Record the displayed
#photo-original rectangle relative to the layout before clipping. Measure
the model on the full screenshot, without resizing the columns separately.

Coordinates start at the upper left, x right and y down. Read the original
JPEGs at their natural sizes. Read the midpoint of each curved end, the two
earpiece openings, the outer black lens corners and then the active LCD
corners. Use the bounding centre of each music symbol, wordmark, coloured
strip, OK button and microphone. Read the bottom of the navigation panel
and the front slider at their midpoints. On the open phone measure the
centres between keypad seams in row-major order and the lower body's tip.

Landmarks used for fitting also appear in these residuals. The results
describe projected agreement at these points, not manufacturing accuracy.
Rounding, highlights, the sloping lower edge and shadows introduce an
uncertainty of several original pixels. Each view has its own pixel scale.
"""

import argparse
from math import sqrt
from typing import NamedTuple


LANDMARKS = (
    "机顶", "听筒左孔", "听筒右孔",
    "黑框左上", "黑框右上", "黑框左下", "黑框右下",
    "液晶左上", "液晶右上", "液晶左下", "液晶右下",
    "上一曲", "播放", "下一曲", "侧边字标",
    "左软键", "右软键", "接听", "挂断", "确认", "麦克风",
    "导航板下沿", "滑盖下沿",
    "1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#", "机底",
)


class Photo(NamedTuple):
    label: str
    native_width: int
    left: float
    top: float
    width: float
    points: tuple


# src/references/5300_0.jpg (376 x 752) and 5300_1.jpg (417 x 624).
PHOTOS = (
    Photo("展开", 376, 111.4877, 57.6328, 295.85934, (
        (173, 20), (144, 34), (213, 41),
        (76, 70), (282, 89), (76, 310), (295, 325),
        (94, 97), (263, 112), (94, 294), (272, 306),
        (61, 104.5), (61, 189), (60, 279), (301, 205),
        (109, 334), (263, 344), (111, 386), (264, 396), (187, 369), (295, 409),
        (189, 426), (184, 485),
        (98.5, 516.5), (180, 522.5), (260, 523.5),
        (99, 557), (181, 563), (261.5, 564),
        (99, 598.5), (181.5, 604.5), (263, 605),
        (100, 641), (183, 647), (264.5, 647), (177, 727),
    )),
    Photo("合上", 417, 31.11494, 48.97318, 419.59375, (
        (219, 33), (175, 73), (248, 73),
        (99, 133), (324, 132), (101, 417), (322, 417),
        (124, 157), (304, 157), (124, 397), (304, 397),
        (87, 172.5), (87, 276.5), (87, 380.5), (339, 272.5),
        (135, 441), (288, 441), (137, 496), (285, 496), (212, 471), (321, 507),
        (211, 531), (217, 577),
    )),
)

# Starting rotations (-19, 3.6, -1.2) and (0, 0, 0), in degrees.
BEFORE = (
    (
        (779, 71), (756, 85), (808, 88),
        (700, 116), (862, 124), (694, 317), (860, 324),
        (714, 135), (848, 141), (711, 300), (845, 306),
        (689, 138), (686, 214.5), (683, 293), (869, 222.5),
        (719, 336), (834, 341), (717, 378), (834, 382), (777, 358), (857, 392),
        (775, 405), (774, 455),
        (711, 477.5), (771.5, 481.5), (831.5, 482),
        (710, 508), (770.5, 512), (831, 512.5),
        (709.5, 539), (770.5, 543), (831, 543),
        (708.5, 570), (769.5, 574), (830.5, 574), (768, 634),
    ),
    (
        (774, 73), (737, 104), (810, 104),
        (659, 155), (888, 155), (659, 457), (888, 457),
        (679, 182), (868, 182), (679, 432), (868, 432),
        (644, 189.5), (644, 306), (644, 423), (902, 306),
        (694, 484), (852, 484), (694, 542), (852, 542), (774, 514), (888, 556),
        (774, 577), (774, 636),
    ),
)

# Same photo framing, model rotations (-29.28, 9.78, 1.12) and
# (11.62, -1.16, 0). Music keys still centred at 7.83 with 19.04 mm pitch.
REGISTERED = (
    (
        (769, 77), (747, 87), (799, 91),
        (692, 114), (855, 126), (692, 303), (863, 314),
        (707, 135), (841, 144), (707, 287), (846, 297),
        (681, 133.5), (681, 205.5), (680, 280.5), (869, 219.5),
        (719, 323), (838, 330), (719, 362), (839, 370), (780, 345), (866, 380),
        (779, 391), (774, 445),
        (711.5, 468.5), (774.5, 473.5), (837, 475.5),
        (711, 498.5), (775, 503.5), (838, 505.5),
        (711.5, 529), (776, 534), (839.5, 536),
        (711.5, 560.5), (776.5, 565.5), (840.5, 567), (772, 633),
    ),
    (
        (767, 89), (729, 128), (803, 128),
        (653, 179), (879, 179), (655, 469), (877, 469),
        (674, 205), (859, 205), (676, 444), (857, 444),
        (638, 212), (639, 325.5), (640, 436.5), (895, 325.5),
        (690, 495), (842, 495), (691, 550), (842, 550), (766, 524), (876, 563),
        (766, 581), (767, 630),
    ),
)

# Separate capture with the same settings after moving the media keys to
# 7.36 mm with 17.70 mm pitch. All other landmark readings were unchanged.
MEDIA = (
    ((681, 140.5), (681, 207.5), (680, 277)),
    ((638, 223), (639, 328.5), (640, 431.5)),
)
AFTER = tuple(view[:11] + icons + view[14:] for view, icons in zip(REGISTERED, MEDIA))


def residuals(photo, readings):
    if len(photo.points) != len(readings):
        raise ValueError("Landmark count differs between model and photo")
    ratio = photo.native_width / photo.width
    return [
        ((x - 521 - photo.left) * ratio - u, (y - photo.top) * ratio - v)
        for (x, y), (u, v) in zip(readings, photo.points)
    ]


def rms(points):
    return sqrt(sum(x*x + y*y for x, y in points) / len(points))


def main():
    parser = argparse.ArgumentParser(description="复算诺基亚 5300 展开、合上两图的点位误差。")
    parser.add_argument("--points", action="store_true", help="显示各点横向和纵向的偏差")
    args = parser.parse_args()
    print("单位为各自原图的像素，各点等权。正值向右、向下。")
    for label, stage in (("配准前", BEFORE), ("只调整相机", REGISTERED), ("再调整音乐键", AFTER)):
        print(label)
        combined = []
        for photo, reading in zip(PHOTOS, stage):
            delta = residuals(photo, reading)
            combined.extend(delta)
            print(f"  {photo.label}  {len(delta)} 点 RMS {rms(delta):.1f}  黑框 {rms(delta[3:7]):.1f}"
                  f"  液晶 {rms(delta[7:11]):.1f}  音乐键 {rms(delta[11:14]):.1f}")
            if args.points:
                for name, (dx, dy) in zip(LANDMARKS, delta):
                    print(f"    {name}\t{dx:+6.1f}\t{dy:+6.1f}")
        print(f"  合计 {len(combined)} 点 RMS {rms(combined):.1f}")


if __name__ == "__main__":
    main()
