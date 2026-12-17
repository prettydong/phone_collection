#!/usr/bin/env python3
"""Recalculate N95 photo-comparison errors with Python 3.8+ (standard library).

Run python3 tools/n95-registration.py or add --points to list residuals.
The readings are saved manual observations of the comparison at 100% zoom.
They do not automatically update with later model changes. The same points
were used to guide camera adjustments. Allow several pixels of uncertainty
when selecting centres and corners, especially in the oblique photo.

Record both panes from the top left of .compare-layout. For a new reading
save each point on the model in the order below, plus (x, y, width) for
the uncut #photo-original relative to that layout and the distance between
pane origins. Positive x points right. Positive y points down.
The numeric view includes the six intersections of the horizontal and
vertical key dividers. The media view uses the four transport icons.
"""

import argparse
from math import sqrt


VIEWS = ("展开", "合上", "影音键")
LABELS = (
    "NOKIA", "N95", "听筒", "感光窗", "前摄",
    "黑框左上", "黑框右上", "黑框左下", "黑框右下",
    "左软键隔条", "右软键隔条", "功能表", "多媒体", "确认键",
    "上盖顶边中点", "上盖底边中点",
)
EXTRA = (
    ("12/45", "23/56", "45/78", "56/89", "78/*0", "89/0#"),
    (),
    ("上一曲", "停止", "播放", "下一曲"),
)

# Pixel coordinates in n95_17.jpg, n95_0.jpg and n95_16.jpg respectively.
# All three original photographs are 960 pixels wide.
ORIGINALS = (
    (
        (296, 192), (329, 212), (451, 197), (525, 197), (591, 197),
        (246, 264), (655, 267), (248, 807), (651, 809),
        (264, 990), (635, 990), (336, 977), (561, 978), (448, 981),
        (451, 142), (447, 1116),
        (383, 1205), (511, 1205), (383, 1260), (511, 1260), (383, 1314), (511, 1314),
    ),
    (
        (321, 174), (362, 203), (508, 187), (597, 189), (674, 191),
        (260, 263), (747, 277), (260, 938), (744, 929),
        (282, 1167), (723, 1149), (367, 1151), (641, 1139), (507, 1148),
        (504, 126), (505, 1315),
    ),
    (
        (163, 289), (182, 264), (209, 193), (226, 149), (241, 114),
        (205, 326), (298, 92), (591, 411), (652, 160),
        (737, 431), (780, 192), (736, 381), (763, 235), (752, 306),
        (178, 196), (841, 341),
        (125, 280), (146, 225), (169, 172), (193, 125),
    ),
)

# Each sample contains the label, pane offset, three photo rectangles
# and the model landmark readings in the full two-pane screenshot.
SAMPLES = (
    (
        "调整前 1250 × 957", 521,
        ((44.55, 20.7, 417.91), (26.06, 19.85, 453.06), (-0.51, 193.13, 518.39)),
        (
            (
                (699, 92), (714, 100), (769, 95), (799, 94), (830, 94),
                (677, 127), (858, 124), (681, 369), (861, 366),
                (692, 446), (855, 443), (722, 442), (824, 439), (773, 442),
                (768, 72), (773, 502),
                (748, 538), (805, 537), (748, 565), (805, 564), (749, 593), (805, 592),
            ),
            (
                (697, 109), (717, 119), (784, 118), (824, 119), (861, 121),
                (669, 153), (895, 159), (658, 451), (884, 457),
                (668, 539), (869, 552), (705, 541), (830, 545), (768, 547),
                (785, 85), (768, 624),
            ),
            (
                (616, 357), (626, 345), (638, 311), (644, 286), (651, 262),
                (637, 386), (686, 248), (850, 432), (891, 288),
                (910, 434), (968, 306), (922, 410), (947, 328), (937, 368),
                (628, 304), (979, 392),
                (577, 365), (589, 332), (598, 298), (611, 265),
            ),
        ),
    ),
    (
        "调整后 1250 × 957", 521,
        ((73.8, 44.65, 383.98), (46.14, 46.21, 408.98), (21.37, 211.96, 481.59)),
        (
            (
                (714, 121), (727, 129), (776, 123), (805, 123), (832, 125),
                (694, 152), (856, 153), (694, 368), (855, 369),
                (702, 440), (846, 441), (729, 437), (820, 438), (774, 438),
                (776, 104), (775, 491),
                (749, 525), (799, 525), (749, 550), (799, 550), (749, 574), (799, 574),
            ),
            (
                (704, 119), (721, 130), (784, 127), (820, 128), (855, 129),
                (678, 160), (884, 166), (678, 446), (884, 444),
                (689, 541), (875, 536), (724, 536), (841, 533), (784, 535),
                (781, 98), (782, 606),
            ),
            (
                (628, 358), (635, 347), (652, 310), (659, 288), (667, 271),
                (647, 378), (696, 259), (837, 420), (871, 293),
                (904, 430), (937, 310), (910, 402), (925, 331), (919, 364),
                (637, 308), (958, 375),
                (600, 354), (611, 325), (623, 298), (635, 272),
            ),
        ),
    ),
    (
        "调整后 900 × 730", 411,
        ((74.93, 43.94, 264.03), (55.92, 45.01, 281.22), (16.74, 145.47, 377.09)),
        (
            (
                (567, 96), (576, 102), (610, 97), (630, 98), (649, 98),
                (554, 118), (666, 118), (554, 266), (666, 266),
                (560, 316), (658, 316), (578, 313), (640, 313), (610, 314),
                (610, 84), (610, 350),
                (592, 373), (627, 373), (592, 390), (627, 390), (592, 407), (627, 407),
            ),
            (
                (560, 96), (574, 104), (616, 100), (642, 100), (665, 101),
                (543, 123), (686, 126), (543, 319), (686, 318),
                (551, 384), (677, 381), (575, 380), (655, 380), (615, 382),
                (616, 80), (614, 430),
            ),
            (
                (497, 257), (502, 247), (514, 219), (520, 205), (526, 192),
                (512, 273), (547, 183), (661, 306), (691, 212),
                (712, 311), (738, 220), (716, 295), (727, 238), (723, 266),
                (504, 216), (753, 273),
                (476, 256), (485, 236), (493, 214), (503, 194),
            ),
        ),
    ),
)


def rms(errors):
    """RMS Euclidean displacement = sqrt(sum(dx² + dy²) / N)."""
    return sqrt(sum(dx * dx + dy * dy for dx, dy in errors) / len(errors))


def main():
    parser = argparse.ArgumentParser(description="复算 N95 历次截图的标记点误差。")
    parser.add_argument("--points", action="store_true", help="列出各点的横向与纵向偏差")
    args = parser.parse_args()
    print("单位为原图像素。各点等权，正值向右、向下。")
    for stage, pane_offset, boxes, marks in SAMPLES:
        print(f"\n{stage}")
        combined = []
        if len(boxes) != len(VIEWS) or len(marks) != len(VIEWS):
            raise ValueError("Expected three comparison views")
        for i, ((x, y, w), data, ref) in enumerate(zip(boxes, marks, ORIGINALS)):
            labels = LABELS + EXTRA[i]
            if not len(data) == len(ref) == len(labels):
                raise ValueError("Number of observations differs from expected count")
            scale = 960 / w
            errors = [
                ((u - pane_offset - x) * scale - a, (v - y) * scale - b)
                for (u, v), (a, b) in zip(data, ref)
            ]
            combined.extend(errors)
            print(f"  {VIEWS[i]}  {len(errors)} 点 RMS {rms(errors):.2f}"
                  f"  听筒及传感器 {rms(errors[2:5]):.2f}  黑框四角 {rms(errors[5:9]):.2f}")
            if args.points:
                for name, (dx, dy) in zip(labels, errors):
                    print(f"    {name}\t{dx:+6.1f}\t{dy:+6.1f}")
        print(f"  合计  {len(combined)} 点 RMS {rms(combined):.2f}")


if __name__ == "__main__":
    main()
