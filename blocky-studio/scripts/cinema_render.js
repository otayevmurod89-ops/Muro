// node scripts/cinema_render.js <outdir> <w> <h> <workers> <spec>   spec: "all" | "a-b" | "f1,f2,..." | "board[:u]"
// Existing frames are skipped, so an interrupted render continues where it stopped.
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
(async () => {
  const [dir, w, h, n, spec] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true }); const data = JSON.parse(fs.readFileSync((process.env.LAB || ".lab") + "/data.json", "utf8")); let jobs = null; const t0 = Date.now(); let done = 0;
  const name = (f) => path.join(dir, `f${String(f).padStart(5, "0")}.jpg`);
  const worker = async (k) => {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }); const p = await b.newPage(); p.setDefaultTimeout(0);
    p.on("pageerror", (e) => console.log("PAGE", e.message.slice(0, 300))); p.on("console", (m) => { const t = m.text(); if (m.type() === "error" || /shader|undefined/i.test(t)) console.log(t.slice(0, 400)); });
    await p.goto("http://localhost:8766/" + (process.env.LAB || ".lab") + "/main.html"); const info = await p.evaluate(([w, h, d, s]) => boot(w, h, d, s), [+w, +h, data, +(process.env.SS || 1)]);
    if (!jobs) { // whole shots go to one worker: opening a shot is the costly part
      let fr = []; if (spec.startsWith("board")) { const us = (spec.split(":")[1] || "0.5").split(",").map(Number); fr = info.map((s) => us.map((u) => Math.round(s.start + (s.end - 1 - s.start) * u))); } else if (spec === "all") fr = info.map((s) => Array.from({ length: s.end - s.start }, (_, i) => s.start + i)); else if (/^\d+-\d+$/.test(spec)) { const [a, c] = spec.split("-").map(Number); fr = info.map((s) => Array.from({ length: s.end - s.start }, (_, i) => s.start + i).filter((f) => f >= a && f <= c)); } else { const L = spec.split(",").map(Number); fr = info.map((s) => L.filter((f) => f >= s.start && f < s.end)); }
      jobs = fr.map((L) => L.filter((f) => !fs.existsSync(name(f)))).filter((L) => L.length).flatMap((L) => { const o = []; for (let i = 0; i < L.length; i += 24) o.push(L.slice(i, i + 24)); return o; }); fs.writeFileSync(path.join(dir, "info.json"), JSON.stringify(info)); }
    while (jobs.length) { const L = jobs.shift(); for (const f of L) { const u = await p.evaluate((f) => frame(f), f); fs.writeFileSync(name(f) + ".tmp", Buffer.from(u.split(",")[1], "base64")); fs.renameSync(name(f) + ".tmp", name(f)); done++; if (done % 20 === 0) console.log(done, "frames", ((Date.now() - t0) / 1000 / done).toFixed(2), "s/frame"); } }
    await b.close();
  };
  const ws = [worker(0)]; for (let k = 1; k < +n; k++) ws.push((async () => { while (!jobs) await new Promise((r) => setTimeout(r, 200)); return worker(k); })()); await Promise.all(ws); console.log("done", done, ((Date.now() - t0) / 1000).toFixed(0), "s");
})();
