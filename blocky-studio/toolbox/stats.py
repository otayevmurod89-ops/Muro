"""Free channel numbers from YouTube's public feed (last 15 videos). usage: python toolbox/stats.py  -> prints and appends challenge/stats.csv"""
import re, datetime, subprocess
x = subprocess.run(["curl", "-sS", "-m", "25", "https://www.youtube.com/feeds/videos.xml?channel_id=UCrGS9MEfMkBrm_uJYHeh5Wg"], capture_output=True, text=True).stdout
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"); g = lambda r, e: (re.search(r, e, re.S) or [0, ""])[1]; tot = 0
with open("challenge/stats.csv", "a") as f:
    for e in x.split("<entry>")[1:]:
        r = [now, g(r"<yt:videoId>(.*?)<", e), g(r"<published>(.*?)<", e)[:16], g(r'views="(\d+)"', e), g(r'count="(\d+)"', e), g(r"<title>(.*?)<", e).replace(",", " ")]; tot += int(r[3] or 0); f.write(",".join(r) + "\n"); print(*r[1:], sep="\t")
print("total of these", tot)
