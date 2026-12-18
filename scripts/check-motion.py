"""Frame-0 motion check for a rendered short (TLT playbook rule 6: the impossible thing is moving at frame 0;
a held card over a still scene lost viewers at 0:01 on Stones, 2026-12-11).

Samples frames 0, 6, 12, ... up to --until seconds (default 3) of the MP4 as small greyscale images and fails
if any two neighbours are nearly the same (mean absolute difference below --min, in 0-255 grey levels).

Run: python3 scripts/check-motion.py <file.mp4> [--until=3] [--step=6] [--min=0.6]
"""
import subprocess, sys

args = [a for a in sys.argv[1:] if not a.startswith("--")]
if not args:
    sys.exit("usage: python3 scripts/check-motion.py <file.mp4> [--until=3] [--step=6] [--min=0.6]")
opt = lambda k, d: next((float(a.split("=")[1]) for a in sys.argv[1:] if a.startswith(f"--{k}=")), d)
UNTIL, STEP, MIN = opt("until", 3), int(opt("step", 6)), opt("min", 0.6)
W, H = 108, 192
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", args[0], "-t", str(UNTIL), "-vf", f"select='not(mod(n\\,{STEP}))',scale={W}:{H},format=gray",
                      "-vsync", "0", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
frames = [raw[i:i + W * H] for i in range(0, len(raw) - W * H + 1, W * H)]
bad = 0
for i in range(1, len(frames)):
    a, b = frames[i - 1], frames[i]
    d = sum(abs(x - y) for x, y in zip(a, b)) / len(a)
    flag = d < MIN
    bad += flag
    print(f"frames {(i - 1) * STEP:4d}->{i * STEP:4d}: mean diff {d:5.2f}{'  STILL' if flag else ''}")
print(f"still pairs: {bad} of {len(frames) - 1}")
sys.exit(1 if bad else 0)
