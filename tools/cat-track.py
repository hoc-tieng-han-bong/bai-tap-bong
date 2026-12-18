"""Cắt một track nghe của sách thành từng câu theo chỗ ngắt nghỉ.

Bước 1, xem chỗ ngắt:  python3 tools/cat-track.py <file.mp3>
   In ra các đoạn có tiếng (giây bắt đầu - kết thúc). Đối chiếu số đoạn với số câu trong sách.
Bước 2, cắt:           python3 tools/cat-track.py <file.mp3> <thư mục audio> <tên, ví dụ t53> [ngưỡng dB] [độ dài im lặng]
   Tạo <tên>-all.mp3 (cả track) và <tên>-1.mp3, <tên>-2.mp3 ... mỗi đoạn một file.
   Nếu số đoạn không khớp số câu: chỉnh ngưỡng (mặc định -35 dB) hoặc độ dài im lặng (mặc định 0.45 giây),
   hoặc gộp/tách tay bằng ffmpeg -ss/-to. Phần nghe EPS-TOPIK thường cắt theo câu hỏi (t57-q1, t57-q2...).
Cần: ffmpeg.
"""
import re, subprocess, sys, os

def voiced(path, db=-35, dur=0.45):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", f"silencedetect=noise={db}dB:d={dur}", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    h, m, sec = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r).groups()
    total = int(h) * 3600 + int(m) * 60 + float(sec)
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]
    segs, cur = [], 0.0
    for s, e in zip(starts, ends + [total]):
        if s - cur > 0.3:
            segs.append((cur, s))
        cur = e
    if total - cur > 0.3:
        segs.append((cur, total))
    return segs

src = sys.argv[1]
db = float(sys.argv[4]) if len(sys.argv) > 4 else -35
dur = float(sys.argv[5]) if len(sys.argv) > 5 else 0.45
segs = voiced(src, db, dur)
for i, (a, b) in enumerate(segs, 1):
    print(f"{i:2d}. {a:6.2f} - {b:6.2f}  ({b - a:.1f}s)")
if len(sys.argv) > 3:
    out, name = sys.argv[2], sys.argv[3]
    os.makedirs(out, exist_ok=True)
    enc = ["-ac", "1", "-ar", "24000", "-b:a", "48k"]
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, *enc, f"{out}/{name}-all.mp3"])
    for i, (a, b) in enumerate(segs, 1):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{max(0, a - 0.15):.2f}", "-to", f"{b + 0.25:.2f}",
                        "-i", src, *enc, f"{out}/{name}-{i}.mp3"])
    print("Đã cắt", len(segs), "đoạn vào", out)
