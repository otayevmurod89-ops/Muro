"""Renders a project's final video in chunks so a long render cannot crash the browser, then joins the chunks and
adds the mixed audio.

usage: python scripts/render_chunks.py projects/<name> [out/<name>.mp4] [--chunk 500] [--concurrency 2] [--browser PATH]

Why: one headless browser rendering thousands of textured frames grows in memory until it crashes (rome-pizza died
at frame 1491 of 2667). Each chunk runs in a fresh browser, so memory starts from zero every 500 frames.
- Resumable: finished chunks in out/<name>_chunks/ are kept; run the same command again after a crash or a stop and
  only the missing chunks are rendered.
- A failed chunk is retried once with concurrency 1 before the script stops.
- Chunks are rendered muted, joined without re-encoding, and the project's mixed audio (final.json "audio", under
  public/) is muxed in at the end.
"""
import json, os, subprocess, sys, time
import imageio_ffmpeg

args = sys.argv[1:]
def opt(name, default):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return default
chunk = int(opt("--chunk", 500)); conc = int(opt("--concurrency", 2)); browser = opt("--browser", None)
if browser is None and os.path.exists("/opt/pw-browsers/chromium_headless_shell"): browser = "/opt/pw-browsers/chromium_headless_shell"
proj = args[0].rstrip("/\\"); name = os.path.basename(proj)
out = args[1] if len(args) > 1 else f"out/{name}.mp4"
final = os.path.join(proj, "final.json")
d = json.load(open(final, encoding="utf-8"))
total = sum(s["frames"] for s in d["shots"]["shots"])
audio = os.path.join("public", d["audio"]) if d.get("audio") else None
FF = imageio_ffmpeg.get_ffmpeg_exe()
cdir = f"out/{name}_chunks"; os.makedirs(cdir, exist_ok=True)
npx = "npx.cmd" if os.name == "nt" else "npx"

def render(s, e, path, c):
    cmd = [npx, "remotion", "render", "src/index.ts", "Final", path, f"--props={final}", "--gl=angle", "--crf=16",
           f"--concurrency={c}", "--timeout=180000", f"--frames={s}-{e}", "--muted", "--log=error"]
    if browser: cmd.append(f"--browser-executable={browser}")
    return subprocess.run(cmd).returncode == 0 and os.path.exists(path) and os.path.getsize(path) > 0

parts, t0 = [], time.time()
starts = list(range(0, total, chunk))
for i, s in enumerate(starts):
    e = min(s + chunk, total) - 1
    path = os.path.join(cdir, f"part_{i:02d}_{s}-{e}.mp4"); parts.append(path)
    if os.path.exists(path) and os.path.getsize(path) > 0:
        print(f"chunk {i + 1}/{len(starts)} frames {s}-{e}: already rendered"); continue
    t = time.time()
    print(f"chunk {i + 1}/{len(starts)} frames {s}-{e} ...", flush=True)
    if not render(s, e, path + ".tmp.mp4", conc):
        print("  failed; retrying with concurrency 1", flush=True)
        if not render(s, e, path + ".tmp.mp4", 1):
            sys.exit(f"chunk {i + 1} failed twice. Run the same command again to resume; finished chunks are kept.")
    os.replace(path + ".tmp.mp4", path)
    done = i + 1; per = (time.time() - t0) / max(1, done)
    print(f"  done in {(time.time() - t) / 60:.1f} min; about {per * (len(starts) - done) / 60:.0f} min left", flush=True)

lst = os.path.join(cdir, "list.txt")
with open(lst, "w", encoding="utf-8") as f:
    for p in parts: f.write(f"file '{os.path.abspath(p)}'\n")
video = os.path.join(cdir, "video.mp4")
subprocess.run([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video], check=True)
if audio and os.path.exists(audio):
    subprocess.run([FF, "-v", "error", "-y", "-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", out], check=True)
else:
    print(f"no mixed audio at {audio}: the video is silent"); os.replace(video, out)
print(f"wrote {out}: {total} frames in {(time.time() - t0) / 60:.0f} min. The chunks in {cdir} can be deleted once you have checked it.")
