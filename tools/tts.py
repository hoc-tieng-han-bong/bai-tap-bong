"""Tạo file mp3 giọng Hàn cho bài tập về nhà và câu hỏi nghe hiểu.

Cách chạy (từ bất kỳ đâu):  python3 tools/tts.py <thư mục trang web>
Cần: pip install edge-tts ; ffmpeg ; node.
Từ vựng (phần "words" và VOCAB): audio/w/<từ>.mp3 và <từ>-slow.mp3, giọng SunHi.
Giọng nữ SunHi đọc câu 가 và câu đơn, giọng nam InJoon đọc câu 나 và bài compose.
Bản "-slow" là đọc chậm thật (-35%), không phải tua chậm. File đã có thì bỏ qua.
"""
import asyncio, json, os, re, subprocess, sys
import edge_tts

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "audio", "tts")
PROXY = os.environ.get("HTTPS_PROXY")
F, M = "ko-KR-SunHiNeural", "ko-KR-InJoonNeural"
os.makedirs(OUT, exist_ok=True)

src = os.path.join(ROOT, "content.js")
both = json.loads(subprocess.check_output(["node", "-e",
    "global.window={};require(process.argv[1]);console.log(JSON.stringify({d:window.DAYS,l:window.LESSONS,v:window.VOCAB}))", src]))
data, lessons, vocab = both["d"], both["l"] or [], both.get("v") or []
WOUT = os.path.join(ROOT, "audio", "w")
os.makedirs(WOUT, exist_ok=True)
sem = asyncio.Semaphore(4)

async def say(text, voice, rate, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return
    async with sem:
        err = None
        for _ in range(3):
            try:
                await edge_tts.Communicate(text, voice, rate=rate, proxy=PROXY).save(path)
                return
            except Exception as e:
                err = e
                await asyncio.sleep(2)
        print("FAIL", path, err)

def concat(parts, out):
    sil = os.path.join(OUT, "_sil.mp3")
    if not os.path.exists(sil):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                        "-t", "0.6", "-b:a", "48k", sil])
    lst = os.path.join(OUT, "_l.txt")
    with open(lst, "w") as f:
        for i, p in enumerate(parts):
            if i:
                f.write(f"file '{sil}'\n")
            f.write(f"file '{p}'\n")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                    "-ac", "1", "-ar", "24000", "-b:a", "48k", out])

async def main():
    jobs, pairs = [], []
    words = {}
    for d in data:
        for p in d["parts"]:
            if p["type"] in ("words", "translate"):
                for it in p["items"]:
                    words[it["ko"]] = it.get("say", it["ko"])
    for b in vocab:
        for w in b["words"]:
            words[w["ko"]] = w.get("say", w["ko"])
    for ko, text in sorted(words.items()):
        name = re.sub(r"[.?!,]", "", ko).strip()
        jobs.append(say(text, F, "-10%", f"{WOUT}/{name}.mp3"))
        jobs.append(say(text, F, "-45%", f"{WOUT}/{name}-slow.mp3"))
    for d in data:
        for p in d["parts"]:
            if p["type"] in ("words", "translate"):
                continue
            if p["type"] == "compose":
                if p.get("say"):
                    jobs.append(say(p["say"], M, "-10%", f"{OUT}/{d['id']}-{p['id']}.mp3"))
                continue
            for i, it in enumerate(p["items"]):
                if "say" not in it:
                    continue
                base = f"{OUT}/{d['id']}-{p['id']}-{i}"
                for suf, rate in (("", "-5%"), ("-slow", "-35%")):
                    if isinstance(it["say"], list):
                        if os.path.exists(f"{base}{suf}.mp3"):
                            continue
                        a, b = f"{base}{suf}-a.mp3", f"{base}{suf}-b.mp3"
                        jobs += [say(it["say"][0], F, rate, a), say(it["say"][1], M, rate, b)]
                        pairs.append(([a, b], f"{base}{suf}.mp3"))
                    else:
                        jobs.append(say(it["say"], F, rate, f"{base}{suf}.mp3"))
    for l in lessons:
        for t in l["tracks"]:
            for i, q in enumerate(t.get("qs", [])):
                jobs.append(say(q["q"], F, "-5%", f"{OUT}/q-{t['id']}-{i}.mp3"))
    await asyncio.gather(*jobs)
    for parts, out in pairs:
        concat(parts, out)
        for x in parts:
            if os.path.exists(x):
                os.remove(x)
    for x in ("_sil.mp3", "_l.txt"):
        if os.path.exists(f"{OUT}/{x}"):
            os.remove(f"{OUT}/{x}")

asyncio.run(main())
print(len(os.listdir(OUT)), "file trong", OUT)
