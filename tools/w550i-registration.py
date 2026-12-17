#!/usr/bin/env python3
"""Recalculate the W550i landmark errors recorded during the photo comparison.

Run with Python 3.8+ (standard library only):
    python3 tools/w550i-registration.py
    python3 tools/w550i-registration.py --points

These are manual observations of three saved stages, not a live model test.
Each original in src/references/w550i_{1,2,3}.jpg is 960 x 1279 pixels.
Use the top left of the original as (0, 0), with +x right and +y down.
For a new reading, open the paired comparison at 100%, save .compare-layout
and mark the model on the full screenshot in the order below. Record the
position and displayed width of #photo-original relative to .compare-layout
before clipping. Use the offset between the two panes, including the gutter.
Do not align, crop or stretch the panels separately to improve the score.

Read all button centres except the soft-key pairs, where the centre of the
horizontal divider is more repeatable. Read the black surround at its outer
corners, not the active LCD. At the hanging loop, use the centre and the
centres of the rounded ends. The end labelled -X is the left end when
closed, the right end when open and the upper end mid-turn. Key columns use
the middle divider. The four landmarks hidden when closed are omitted.

The same landmarks informed camera alignment. This comparison measures
agreement at those points, not an independent accuracy score. Highlights,
occlusion and rounding introduce uncertainty of several original pixels.
"""

import argparse
from math import sqrt
from typing import NamedTuple


PHOTO_WIDTH = 960
VIEWS = ("旋开", "合上", "旋转中")
LANDMARKS = (
    "听筒", "左游戏键", "右游戏键",
    "黑框左上", "黑框右上", "黑框左下", "黑框右下",
    "左软键隔条", "右软键隔条", "确认键", "网络键", "音乐键", "屏下 W 标",
    "挂环槽中点", "槽端 −X", "槽端 +X",
    "底部 W 标", "147* 列", "2580 列", "369# 列",
)
MASK = slice(3, 7)

# Coordinates measured once on the original photographs.
ORIGINALS = (
    (
        (368, 55), (256, 101), (489, 42),
        (257, 161), (518, 94), (342, 486), (602, 419),
        (378, 585), (625, 520), (515, 603), (406, 685), (651, 618), (419, 488),
        (656, 1141), (768, 1098), (546, 1159),
        (636, 1038), (485, 910), (591, 884), (693, 846),
    ),
    (
        (432, 245), (286, 280), (586, 246),
        (280, 358), (612, 313), (345, 775), (681, 724),
        (378, 906), (697, 855), (551, 945), (399, 1043), (722, 987), (441, 787),
        (405, 195), (265, 221), (549, 185),
    ),
    (
        (236, 259), (118, 297), (358, 257),
        (115, 359), (386, 311), (189, 700), (457, 643),
        (224, 802), (477, 746), (363, 826), (246, 911), (498, 850), (268, 704),
        (876, 674), (849, 563), (901, 779),
        (798, 686), (670, 826), (654, 717), (624, 612),
    ),
)


class Reading(NamedTuple):
    photo_left: float
    photo_top: float
    photo_width: float
    points: tuple
    pane_offset: int = 521  # two 507 px columns with a 14 px gutter


# Each point is in the model column of the complete paired screenshot.
# Before and after camera registration: 1028 x 665 layout at 1250 x 957.
STAGES = {
    "配准前": (
        Reading(34.95, 64.02, 446.016, (
            (713, 98), (654, 126), (775, 94),
            (655, 143), (784, 107), (699, 300), (829, 265),
            (715, 352), (842, 318), (784, 354), (729, 397), (854, 363), (734, 294),
            (847, 591), (903, 576), (794, 600),
            (838, 557), (765, 499), (819, 486), (873, 468),
        )),
        Reading(-16.52, -6.49, 562.547, (
            (761, 138), (668, 172), (860, 142),
            (665, 194), (869, 164), (699, 447), (905, 416),
            (719, 526), (911, 497), (821, 543), (726, 597), (921, 573), (749, 450),
            (758, 113), (679, 133), (835, 107),
        )),
        Reading(12.32, 18.37, 488.219, (
            (640, 158), (576, 183), (714, 158),
            (578, 203), (719, 174), (613, 379), (758, 349),
            (630, 433), (762, 405), (703, 441), (640, 485), (776, 457), (652, 380),
            (980, 357), (966, 302), (992, 416),
            (938, 376), (870, 441), (857, 382), (848, 333),
        )),
    ),
    "配准后": (
        Reading(34.95, 64.02, 446.016, (
            (727, 92), (668, 117), (790, 88),
            (670, 134), (798, 101), (712, 290), (842, 253),
            (730, 338), (851, 305), (796, 343), (741, 386), (865, 353), (746, 290),
            (859, 585), (911, 571), (808, 598),
            (852, 548), (778, 489), (830, 475), (882, 460),
        )),
        Reading(25.21, 44.99, 456.578, (
            (754, 160), (676, 185), (833, 161),
            (675, 206), (843, 182), (708, 413), (873, 386),
            (724, 478), (877, 454), (806, 491), (730, 539), (888, 514), (744, 418),
            (744, 143), (682, 155), (810, 137),
        )),
        Reading(25.25, 46.21, 462.047, (
            (661, 178), (600, 201), (726, 175),
            (600, 218), (733, 191), (634, 382), (769, 354),
            (649, 432), (775, 404), (718, 441), (659, 483), (787, 455), (671, 385),
            (966, 369), (954, 318), (979, 422),
            (937, 378), (869, 443), (858, 390), (848, 337),
        )),
    ),
    # walk6: 1028 x 642 layout. The same camera settings are retained.
    "第六轮面板调整后": (
        Reading(43.05, 63.76, 429.50, (
            (728, 88), (676, 112), (785, 83),
            (679, 136), (797, 105), (717, 280), (836, 249),
            (733, 326), (847, 296), (795, 331), (744, 373), (861, 342), (747, 281),
            (856, 564), (907, 550), (805, 576),
            (849, 530), (777, 470), (829, 462), (879, 444),
        )),
        Reading(33.66, 45.43, 439.67, (
            (754, 154), (686, 176), (826, 157),
            (684, 207), (838, 185), (712, 399), (867, 377),
            (724, 460), (872, 438), (803, 476), (734, 520), (882, 496), (751, 404),
            (747, 139), (684, 150), (811, 133),
        )),
        Reading(33.70, 46.61, 444.94, (
            (666, 171), (610, 191), (724, 169),
            (611, 216), (734, 192), (641, 369), (766, 344),
            (656, 417), (775, 392), (719, 427), (665, 466), (785, 441), (674, 371),
            (958, 355), (946, 304), (970, 407),
            (930, 362), (868, 428), (862, 376), (845, 325),
        )),
    ),
}


def residuals(reading, reference):
    """Return (model minus photograph) vectors in unscaled photo pixels."""
    if len(reading.points) != len(reference):
        raise ValueError("Model and photo landmark counts differ")
    scale = PHOTO_WIDTH / reading.photo_width
    return [
        ((x - reading.pane_offset - reading.photo_left) * scale - x_ref,
         (y - reading.photo_top) * scale - y_ref)
        for (x, y), (x_ref, y_ref) in zip(reading.points, reference)
    ]


def rms(errors):
    """RMS Euclidean displacement = sqrt(sum(dx² + dy²) / N)."""
    return sqrt(sum(dx * dx + dy * dy for dx, dy in errors) / len(errors))


def main():
    parser = argparse.ArgumentParser(description="按记录的原图和分栏截图坐标复算 W550i 配准误差。")
    parser.add_argument("--points", action="store_true", help="另列各标记点的横向与纵向偏差")
    args = parser.parse_args()
    print("单位为 960 × 1279 原图像素。各点等权，正值向右、向下。")
    for stage, readings in STAGES.items():
        if len(readings) != len(VIEWS):
            raise ValueError("Expected all three phone positions")
        print(f"\n{stage}")
        combined, masks = [], []
        for view, reference, reading in zip(VIEWS, ORIGINALS, readings):
            errors = residuals(reading, reference)
            combined.extend(errors)
            masks.extend(errors[MASK])
            print(f"  {view}  {len(errors)} 点 RMS {rms(errors):.1f}  黑框四角 RMS {rms(errors[MASK]):.1f}")
            if args.points:
                for label, (dx, dy) in zip(LANDMARKS, errors):
                    print(f"    {label}\t{dx:+6.1f}\t{dy:+6.1f}")
        print(f"  合计  {len(combined)} 点 RMS {rms(combined):.1f}  黑框 {len(masks)} 点 RMS {rms(masks):.1f}")


if __name__ == "__main__":
    main()
