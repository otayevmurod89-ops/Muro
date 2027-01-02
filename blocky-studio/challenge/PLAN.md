# Wrong Century: one-month challenge (2026-12-24 to 2027-01-23)
Goal set by the owner: +400 subscribers and 100,000 views in a month. Two Shorts a day, 13:00 and 20:00 Asia/Tashkent.
**Standing permission** (owner, 2026-12-24): make, approve, schedule and publish these two daily Shorts on @wrongcenturym without asking each time. It covers nothing else: no other platforms, no deleting or editing published videos, no purchases, no replies to comments.
Growth is by the videos only: no bought or fake views, no misleading titles, no copied characters or stories.

## Each film
1. Take the top idea below (or a better one the numbers point to). Check `lab/lessons.md` first.
2. Script 30-45 s, 100-150 words. Hook in the first sentence: a consequence that is already absurd, shown in motion in frame 1. One true fun fact, verified. A twist in the last line that loops back to the first.
3. New story, new place, at least one new real 3D model as the star. CC-BY / CC0 only, credited in the description.
4. Voice, words.json, shots, one-frame board, start/end board, low-res motion preview, fixes, full render.

## A film is published only if ALL of these hold
- every frame present, no frozen frames, no unexplained jumps (`toolbox/scan.py`)
- looked at: whole-film tile, 9 frames of every shot, full-size faces of every speaking character
- nobody cut in half by the frame edge, no floating or intersecting props in focus, no stray teeth, hands readable
- captions readable and spelled right; nothing important under them
- voice check has no problems; the final mix is still recognised word for word; -14 LUFS, peak below -1 dBFS
- the fun fact is true
If a film fails, fix it. If it cannot be fixed in time, skip the slot and tell the owner: a missed slot is better than a bad film.

## Publishing (vidIQ, free, 3 uploads a day, resets 13:00 Tashkent)
upload (`scripts/vidiq_put.sh`) -> thumbnail -> draft with publishAt (+05:00), public, category 24, containsSyntheticMedia false (owner's answer for these cartoons) -> publish -> check status -> log below.
Before publishing, list posts for that day so nothing is ever sent twice.

## Numbers
Free views and likes per video: `python toolbox/stats.py` (public feed, no credits). Run it every morning; also use it to check a title is not already on the channel, because the owner uploads too.
Start (2026-12-24 00:40 Tashkent): 11 videos in 10 days, 615 to 2,107 views each, best: dinosaur car wash, pirate coffee, viking ice cream.
vidIQ statistics cost 5 credits a call and the balance is empty; claim the free daily credits (after 05:00 Tashkent) and spend them once a day on top videos with averageViewPercentage and subscribersGained. Repeat what holds viewers, drop what does not.

### Readings
- **2026-12-24 10:25** (baseline): 19 subscribers, 11 public videos, 16,533 views in the feed. Pisa 1,244 views in 10 hours, the fastest start with Napoleon (1,679 in 20 h).
- About half of the views are swiped away in the first moment (engaged / views = 0.5), and those who stay watch 33 to 66 %. Best: pirate swim school 66 %, Roman pizza 56 %. Worst: caveman barber 33 %, caveman shoes 36 %.
- 1.3 subscribers per 1,000 views. At that rate 100,000 views bring about 130 subscribers; the goal of 400 needs 4 per 1,000.
- So: films of 28 to 35 s; frame 1 already in motion with the absurd thing in it; no shot over 2.5 s; a reason to subscribe inside the story (from 12-25: a short on-screen line in the last second that names the next film, such as "Tomorrow: Santa. Subscribe").
- **2026-12-25 10:25** (vidIQ, 5 credits; it has no rows yet for the films from 12-23 on: Napoleon, Pisa, Newton, Troy). Best held: pirate swim school 65 %, Roman pizza 56 %; worst: caveman barber 33 %, caveman shoes 36 %. Roman pizza brought the most subscribers (5). Unchanged since yesterday. The free feed answered 503 this morning, so no new view totals.

## Ideas (star of the film in brackets; the full calendar is in TOPICS.md)
1. I Caught Newton's Apple: gravity is cancelled, everybody floats [apple tree, floating street]
2. I Gave a Pharaoh a Selfie Stick: the Sphinx lost its nose [Sphinx]
3. I Was Leonardo's Worst Model: why the Mona Lisa smiles like that [Mona Lisa, studio]
4. I Sold Umbrellas in Pompeii: "light ash expected" [Vesuvius]
5. I Taught Vikings to Use Google Reviews: one star for England [longship]
6. I Brought a Drone to a Medieval Battle: they crowned it king [castle, drone]
7. I Fixed Big Ben: it now runs five minutes late [Big Ben]
8. I Gave Cleopatra an Alarm Clock [Egyptian palace]
9. I Brought the Trojans a Second Horse [Trojan horse]
10. I Was the Referee at the First Olympics [Greek stadium]
11. I Opened a Barber Shop for Beethoven [piano]
12. I Gave Columbus Google Maps [caravel]
13. I Built IKEA Stonehenge: one piece left over [Stonehenge]
14. I Delivered Pizza to the Great Wall: 21,000 km, no address [Great Wall]
15. I Taught a Samurai to Use a Vending Machine [Japanese street]
16. I Brought a Vacuum Cleaner to the Moon Landing [lunar module]
17. I Was a Lifeguard for Noah [ark]
18. I Gave Shakespeare Autocorrect [Globe theatre]
19. I Sold Sunscreen to Dracula [castle]
20. I Parked at the Colosseum [Colosseum]

## Log
| Date | Slot | Film | Link | Notes |
|---|---|---|---|---|
| 12-24 | 00:19 | I Fixed the Leaning Tower of Pisa | https://www.youtube.com/watch?v=9Epr5YlDJzs | before the challenge |
| - | cancelled | I Gave Napoleon a Smartphone (second copy) | -bZj-Bz7qdQ, private, never publish draft a226a2c7 | uploaded once. OWNER 12-24: it is already on the channel, never post it again. If another copy exists there, cancel this one |
| 12-24 | 13:00 | I Caught Newton's Apple | https://www.youtube.com/watch?v=TtXFanzLEjs | post 877ca7c2, scheduled, went public at 13:00 (checked) |
| 12-24 | 20:00 | I Accidentally Won the Trojan War | https://www.youtube.com/watch?v=7FFBp56P0eo | went public at 20:00 (checked) |
| 12-25 | 13:00 | I Crashed Santa's Sleigh | https://www.youtube.com/watch?v=jNbJx9TNCUE | public 13:04, Blender version, post 469978b6; old version vpV6DsvxV0A (post 71f7b16c) is private, never publish it |
| 12-25 | 20:00 | I Told Pompeii It Would Be Sunny | [IGMjtbdVQXY](https://www.youtube.com/watch?v=IGMjtbdVQXY) (went out 20:32, publish call was cut off at 19:10) | old version lN-C8l3xkt4 (post 63f378ae) is private and unscheduled, never publish it |
| 12-26 | 13:00 | I Deleted the Mona Lisa's Eyebrows | [_Rpcm_-aQXA](https://www.youtube.com/watch?v=_Rpcm_-aQXA) | post 2517f170, public at 13:00 (checked) |
| 12-26 | 20:00 | I Built Stonehenge Wrong | [E0vJbVDT4Hs](https://www.youtube.com/watch?v=E0vJbVDT4Hs) | post 73fc3344, scheduled; first film with the hidden duck |

## The user's standing look rules (12-25, "miyyanga quyib ol")
1. The sun must look and light like the real one: a real glaring disc in a real sky, never a drawn icon; one hard sun, blue sky light in the shade.
2. Shadows as in life: sharp where things touch, softer with distance, dark enough.
3. Strong, rich colours.
4. Skin and every material smooth, clean and clear.
5. Mountains and landscapes from real 3D models or real terrain, never procedural lumps.
6. 4K files, Blender Cycles, Zack D Films as the bar. Every face checked at full size.

12-25 13:05 reading (public counts): 13 newest videos 20,558 views in all; Trojan War 867 in 17 h, Newton 1,025 in 24 h, Pisa 1,834 in 37 h, Napoleon 3,183 in 2 days (best of the week).

## Rules from the owner, 12-26 ("har bir videodan xulosa chiqar")
1. Never ask permission; keep going for the whole month.
2. Every video gets a written lesson below, and the next film must use it. No mistake twice.
3. Strong hook; funny all the way; never boring; every film better than the last.
4. A joke or a trap that makes people comment.

### Reading 12-26 (vidIQ)
| Film | Views | Stayed (engaged/views) | Watched on average | Subs | Comments |
|---|---|---|---|---|---|
| Pisa (34 s) | 1,349 | 51 % | **79 %** | 1 | 0 |
| Newton (30 s) | first hours | - | 70 % | - | 0 |
| Napoleon (owner's copy) | 1,937 | 38 % | 65 % | 1 | 0 |
| Pirate swim school | 1,255 | 53 % | 65 % | 1 | 0 |
| Roman pizza | 1,921 | **57 %** | 56 % | **5** | 1 |
| Car wash, Vikings, others | 600-2,100 | 41-55 % | 33-49 % | 1-3 | 0-1 |
- The films with real models hold far better (65-79 %) than the block ones (33-56 %). Keep 24-34 s.
- About half swipe away in the first moment: the first frame must already show the disaster, large, with the culprit in it.
- Four comments in 21,000 views: nothing asks for one. From now on **a rubber duck is hidden in every film** (`duck.ts`, one shot, small, never pointed at) and the end card asks "Did you spot the duck? COMMENT + SUBSCRIBE". The description asks for the second it appears.
- The pinned question must be answerable in one word and slightly wrong or silly ("jazz or noise?").
- 12-26 10:25: 22,880 public views on 15 films (+2,300 since yesterday noon). Pompeii 1,107 in 14 h and 11 likes, Santa 1,021 in 21 h, Pisa 1,854, Napoleon 3,332. Comments still about none: the duck starts with Stonehenge.
- **12-26 15:55 reading (day 3):** 23,996 public views on 16 films, +7,463 since the baseline (7.5 % of the goal in 2.2 days, but about 2,300 of that came from Napoleon and Pisa, published before it). Subscribers 19, still +0 since the baseline. New films settle at 1,000 to 1,100 views each: at two a day that is 60,000 to 70,000 views and 60 to 100 subscribers in a month, so the goal needs a few films that break out (3,000+). Watched on average rose: 61 % on 12-21, 69 % on 12-23, against 36 to 55 % the week before.
- Pharaoh uploaded: W2YstenT21k, scheduled 12-27 13:00 (post c8956f21). Lesson: a hat model needs a closer look at 1080p before the Blender test; heads can be hollow under their own hat.
- Big Ben uploaded: OAKsjwU2yuc, scheduled 12-27 20:00 (post a2d358d5). Checks: 798 frames, none missing or frozen, -13.9 LUFS, 83 of 83 words heard, file decodes clean. Lessons: an interior needs its own soft lights (point lights of 20 or more are now large and soft in Blender); dust puffs must fade in, or they start as one white ball.
- 12-28: drone trial and Cleopatra tested in Blender and rendering one after the other (exposure 0.92 and 0.72). Never encode 4K while Blender renders a crowd: the kernel killed both.
- Drone trial: finished and checked (779 frames, none missing or frozen, -13.9 LUFS, 71 of 71 words). Uploaded to vidIQ, draft 08be3ab9 for 12-28 13:00; publish it after 12-27 08:00 UTC, when the daily limit resets.
- **Owner, 12-26 evening: "the pixels are very blurry, make the next videos smooth and sharp."** Right: every film so far was rendered at 900x1600 and enlarged to 4K, and depth blur softened faces. From now on: **rendered at 1440x2560 (2.6 times the pixels), depth blur cut to a quarter (DOF=0.25), hardly any grain.** Always compare a 1:1 crop of a face before a full render. About 30 s a frame, 6 to 7 h a film. Big Ben, drone and Cleopatra are rendered again; Pharaoh could not be replaced in time (daily upload limit).
- **12-27 10:25 reading:** about 26,700 public views (+10,100 since the baseline, 10 % of the goal in 3 days; +2,700 in the last 18 h, the best stretch so far). Mona Lisa went from 843 to 2,189 overnight: a second push after the usual stop near 1,000. Pompeii 1,436, Stonehenge 968 in 14 h. Watched on average: Pisa 78 %, Napoleon 68 %, pirate swim 65 %, Troy 64 %, Newton 62 % against 33 to 55 % for the older, longer films. Subscribers per film still 0 to 5. Shares 0 to 2 per film: next lever is an ending people want to send to a friend.
- Both of today's films are uploaded: Pharaoh 13:00; Big Ben 20:00 (to be replaced by the sharp version after 13:00).
- Sharp Big Ben is ready (798 frames, checked at 1:1), draft 9d7bf103 rev fc6bee3c for 12-27 20:00; publish after 08:00 UTC, then unschedule the blurry one (post a2d358d5, OAKsjwU2yuc). Drone draft 08be3ab9 still holds the blurry video: replace it with the sharp render before publishing.
- 12-27 13:25: sharp Big Ben is on YouTube (Yk-arolTg70, post 9d7bf103) for 20:00; the blurry one (OAKsjwU2yuc) taken off the schedule, stays private: **never publish draft a2d358d5**. YouTube answered rateLimitExceeded at first; vidIQ tried again by itself and it passed in 15 minutes.
- 12-27 19:10: sharp drone film on YouTube (kX3ITWOPnQA, post 08be3ab9) for 12-28 13:00. Changing the video of a vidIQ draft clears its publish time: always send publishAt again and read scheduledFor before publishing.
- Pharaoh 964 views in 5 h, Mona Lisa 2,399.
- **12-27 15:35 UTC: THE CHANNEL WAS TERMINATED BY YOUTUBE.** The channel page says "This account has been terminated for a violation of YouTube's Terms of Service"; all videos answer 404 and vidIQ lost its access. Some time between 14:09 UTC (last successful upload) and 15:31 UTC. The page does not name the policy; the owner's email should. Big Ben never went public.
- Production is stopped: evening task switched off. Do not upload anywhere, and do not create or use another channel to go around the termination. Next step is the owner's appeal (challenge/APPEAL.md). Resume only if the channel is back and the owner says so.
- **12-30: the appeal was refused; all the owner's YouTube channels are closed.** New agreement: I make the films and send them in the chat with an Instagram caption (challenge/instagram/<film>.txt, under 2,200 characters, 5 hashtags, model credits). The owner posts to Instagram by hand. **I upload and publish nothing anywhere.** Evening task is on again with this text; morning check stays off. Cleopatra render resumed 04:44 UTC.
- **OWNER, 12-30: "no duck at all, not in the picture and not in the videos".** The hidden duck and "FIND THE DUCK" are gone from the code of Big Ben, drone, Cleopatra, Nero and Columbus (end card now: "TELL ME IN THE COMMENTS"). Never add a duck again. Big Ben and drone are being repaired (only the changed frames are rendered again). Stonehenge and Pharaoh still have one: repair before the owner posts them.
- Instagram picture: the narrator himself, plain, on blue: `challenge/instagram_avatar.jpg`. The helmet picture and the duck picture were both refused.
- **OWNER, 12-30: "change the colour of the character's clothes in the next videos".** Every film now dresses the narrator in its own colour, never the same as the film before: `wear(top, trousers?)` in the film's entry file (`src/cinema/<film>.ts`, before `film()`). Cleopatra green, Nero referee yellow, Columbus turquoise. Orange is over. Choose a colour that is not in the set, the props he holds or the other person's clothes; check it on a quick board. Cleopatra's finished orange frames were deleted and are rendered again.
- 12-30: duck-free Big Ben and drone checked (none missing or frozen, -13.9 LUFS) and sent in the chat (bigben-NEW.mp4, drone-NEW.mp4). Cleopatra rendering (green shirt).
- **OWNER, 12-30: "from now on put dirty-minded things at the end, like the egg of the rooster and the drone, even more dirty minded, so people get the joke late".** Every film ends on a double meaning: the words sound rude, **the picture is always innocent** (an object with a harmless explanation, nobody undressed, no sexual poses, never with children), so Instagram does not limit it. The harmless answer comes last, end card "WHAT DID YOU THINK?" or a question in the same spirit.
  - Cleopatra (done, rendering): "And why is her bag vibrating?" ... "Relax! It's an alarm clock."
  - Nero (to do): after "I'm number eleven!": his wife calls: "Why are you out of breath?" "Nero rode all day!"
  - Columbus (to do): the GPS sinks: "Go deeper. Deeper. Too deep! You have arrived."
- **OWNER, 12-30: "don't wait for tomorrow or a certain hour: make the videos one after the other and send each when it is done, start the next at once; not two a day any more".** No slots, no daily number. `scripts/queue.sh <queue file>` renders without a pause (queue: scratchpad `q/films`, log `q/films.log`; add lines at any time). Queue now: Cleopatra, Nero, Columbus (both with new double-meaning endings, tested in Blender at exposure 0.9, VAR picture in place). While one renders, prepare the next topic (samurai vending machine) and add it before the queue runs dry. Captions ready in challenge/instagram/.
- 12-30: samurai vending machine film written (892 frames, shirt violet #8a4dff, ending: a closed paper door, "It won't go in!" "Push harder!" "It's too big!" = a giant gold koban). A rigid suit of armour can be hung on a Fuse skeleton: `src/cinema/samurai_cast.ts` (weights from the nearest body points in the suit's own pose; arms without hand twist, everything beyond 23 cm from the axis belongs to an arm, or the sleeves tear). Blend-less glb parts can need DoubleSide, or packs turn black.
- **OWNER, 12-30 evening: "at least 3 videos a day, but look at the quality: faces are weird, pixels are visible; raise the quality, realistic colours".** Causes found at 1:1: the whole face had 250 pixels of texture, half shut lids, neon shirt colours, saturation x1.34 on a punchy look. Now: skin pictures sharpened 4x (`scripts/texup.py`, Real-ESRGAN) plus pores and stubble (`scripts/skintex.py`), relief for skin, cloth and hair in `bl_render.py`, saturation x1.06, muted shirt colours, lids open, exposure about 0.4 lower than before. Rendered and delivered at 1080x1920 (what Instagram shows), 24 fps, 7 samples: about 7 to 8 h a film instead of 11 to 12. The FAST denoiser is quicker but leaves jagged edges on hands: never use it. Every new character needs texup + a 1:1 look at the face before the full render.
- OWNER, 12-30: "make the colours like real life too". `bl_render.py` now passes every colour through `natural()` (no pure colours, nothing reflects more than real paint or cloth), sand and stone get their own correction (`EARTH`: they came out pink), the sky fills the shade less (SKYL 0.4) so shadows are deeper. Exposure: Cleopatra 0.32, the others 0.45.

**31 dekabr:** Kleopatra yuborildi (33 s, hamma tekshiruvdan o'tdi). Neronda topilgan kamchiliklar tuzatildi va film boshidan chizilyapti: kiyim choklaridagi qora nuqtalar (`scripts/bleed.py`), futbol to'pi (silliq tekstura), hushtak yo'nalishi, matoning plastik yaltirashi (`bl_render.py` cloth), otlarning yungi. Xitoy devori navbatga qo'yildi.
**31 dekabr, kechqurun:** Neron va Kolumb yuborildi (31.6 s, -14.1 LUFS, cho'qqi -1.8 dB, 79/79 so'z, qotgan yoki sakragan kadr yo'q). `finish.sh` endi matolarning haddan tashqari to'q ranglarini yumshatadi (`scripts/natural_lut.py`, har bir filmda avtomatik) va ovoz cho'qqisini to'g'ri cheklaydi. Navbatda: Samuray, Xitoy devori.
- 12-31: "I Gave Julius Caesar a Calendar App" yozildi (718 kadr, jigarrang ko'ylak, `src/cinema/caesar*.ts`, lab `.lab_cae`): yil 445 kun edi (mil. av. 46, haqiqiy). Oxiri: parda ortidagi ikki ovoz ("It's so long!" "It won't fit in here!") = 445 kunlik taqvim o'rami. GL kadrlari ko'rildi; Blender sinovi Samuraydan keyin. Navbat: Samuray, Xitoy devori, Sezar.
- 01-01: Samuray yuborildi. "I Gave Shakespeare Autocorrect" yozildi (679 kadr, to'q qizil ko'ylak, `src/cinema/shakespeare*.ts`, lab `.lab_sha`): olti imzo saqlangan, hech biri "Shakespeare" emas. Oxiri: eshik ortida "Pull it out!" "It squirts!" = siyoh shishasi. Blenderda sinaldi, navbatda Sezardan keyin. Keyingi filmda boshqa ko'ylak rangi.

- 01-01 (kechqurun): Shekspir yuborildi (28.29 s, -14.1 LUFS, 72/73 so'z). Sparta chizilmoqda, keyin Oy, Kolizey, Vikinglar. "I Gave the Vikings Online Reviews" yozildi (676 kadr, havorang ko'ylak, `src/cinema/viking*.ts`, lab `.lab_vik`): fakt = shanba cho'milishi (Jon Uollingfordga nisbat berilgan yilnoma). Oxiri: kema yonida "Use both hands! Faster! Deeper!" = eshkak darsi.
- 01-01 20:58 UTC+5: Sparta yuborildi (31.4 s, -14.0 LUFS, -1.8 dB, 84/86 so'z, qotgan kadr yo'q). "IF." taxtasidan chiqib turgan barmoq 56 kadrda olib tashlandi.
- 01-01 (kechasi): "I Sold Sunscreen to Dracula" yozildi (698 kadr, yalpizrang ko`ylak, `src/cinema/dracula*.ts`, lab `.lab_drac`): fakt = 1897-yil kitobida Drakula kunduzi yuradi, quyosh o`limi 1922-yil filmidan. 1922 sahnasi oq-qora: `out/drac_dump.bw` = "385-442" (grade4k.py o`qiydi). Oxiri: eshik ortida "too big / push harder" = tobutga flamingo joylash. Navbatda Vikinglardan keyin.
- 02-01 00:10 UTC+5: Oy filmi yuborildi (27.3 s, -14.0 LUFS, -1.9 dB, 79/79 so`z). Aksirishda tutun qattiq sharga aylangan edi: Cycles `transparent_max_bounces` 20 dan 128 ga oshirildi, 10 kadr qayta chizildi. Qayta chizishda `blender_dump.js` ayni shu kadrlar bilan boshlanishi kerak (birinchi kadr to`liq sahnani saqlaydi).
- 02-01 (Toshkent, tongda): Kolizey yuborildi (26.3 s, -13.9 LUFS, 72/72 so`z). "Vikinglar" (1291 kadr, 140 so`z) va "Drakula" (1250 kadr, 123 so`z) yangi uslubda qayta yozildi: hikoya boshidan, har qahramonga alohida jonli ovoz, fakt izoh matnida. Navbat: ritsar -> Vikinglar -> Drakula. ElevenLabs krediti: ~5 000 qoldi.
- 02-01 10:10 UTC+5: Ritsar yuborildi (48.6 s, -13.9 LUFS, 126/126 so`z, qotgan kadr yo`q). "Relax" sahnasida hikoyachi o`ng chetda kesilgan edi: kamera uzoqlashtirildi, 73 kadr qayta chizildi. Vikinglar chizilmoqda.
- 02-01 15:40 UTC+5: "How does a vacuum cleaner work?" yuborildi (46.1 s, 3D chizma uslubi, -14.0 LUFS, -1.9 dB, 133/133 so`z, yetishmagan yoki qotgan kadr yo`q). Kadr ~5.4 s (Blender bilan yonma-yon).
- 02-01 18:50 UTC+5: Vikinglar yuborildi (53.8 s, -13.9 LUFS, -1.9 dB, 139/140 so`z, qotgan kadr yo`q). Eshik tepasidagi ikki devor ustma-ust tushib miltillagan edi: tuzatildi, 80 kadr qayta chizildi. Drakula chizilmoqda. Chang yutgichning o`zbekcha nusxasi ham chizilmoqda.
- 02-01 19:30 UTC+5: chang yutgich videosi o`zbekcha yuborildi (46.8 s, -14.0 LUFS, -1.9 dB, ovoz "Akmal"). "Mtech Explainer" profil rasmi va inglizcha banner yuborildi (`projects/mtech-brand`).
