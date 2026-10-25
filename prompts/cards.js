/* generated from pack.json — teasers only; full prompts ship in the paid pack */
window.PACK={
 "free": {
  "id": "chime-dial",
  "title": "Chime Word Dial",
  "title_ar": "دائرة الرنّات",
  "tool": "Claude Code · Canvas",
  "makes": "A 22-second vertical film where a ringtone plays as a visible sequencer and each turn of the dial writes one of your service words out of small rainbow copies of your logo.",
  "time": "about 2–3 hours",
  "media": "chime",
  "prompt": "Build a 22-second vertical sequencer film: 1080x1920, 30 fps, one 2D canvas plus DOM text, every frame a pure function of time t. The sound and the picture share one clock.\n\nStep 1, the score. Write a Python script (numpy) that writes notes.json (time, midi, velocity, accent) and a 48 kHz wav. Melody: [YOUR 13-NOTE PHRASE, or a public-domain tune; never a brand's ringtone recording], at ringtone speed (an eighth about 0.125 s). It plays four times, starting at 0.0, 4.0, 8.45 and 12.75, with a 1 s hold after each so the word can be read. Timbre: plucked string plus soft marimba, 1.2 ms attack, a dry 3.2 kHz tick on every note alternating left and right, +7 dB presence at 3.2 kHz, a quiet drone around -26 dB, a short dark room. Master -14 LUFS, peak at most -1.5 dBTP.\n\nStep 2, the picture, read from notes.json only. Dial centre (540, 1030). One thin ring per pitch, radius 140 to 430 px (low inside, high outside); a ring flashes when its pitch sounds (decay 0.14 s). An arm sweeps one full turn per phrase and stands on slice i at note i. Each turn writes one English word in a heavy sans (fit to 820 px wide), sampled on a staggered 14 px grid; every sample point is a 24 px copy of [YOUR LOGO PNG] tinted by its angle on a colour wheel (#ff2fb0, #ff6a2e, #ffd23f, #2bd9ff, #6a4bff, #b100ff), popping in on a spring (k 320, c 17) on the note that owns its slice, so the word completes exactly as the turn closes. Words: [YOUR FOUR SERVICES], with the word also on top (Arabic 72 px, English mono 28 px). The background tint shifts per word (deep navy, wine, teal, maroon). At 15.45 the last word flies into the logo; from 16.0 the lockup and contact card build one note per element; hold to 22.\n\nCheck every note onset in the wav is within 30 ms of notes.json. Show stills every 0.5 s, then render with headless Chrome and mux the wav with ffmpeg.",
  "tweak": "Change the four words and the four background tints; the melody positions stay the same so the viewer learns the pattern."
 },
 "cards": [
  {
   "id": "ink-burst-film",
   "title": "Ink Burst Film",
   "title_ar": "فيلم انفجار الحبر",
   "tool": "Claude Code · WebGL",
   "makes": "A 20-second vertical brand film of macro ink bursts drawn in a shader, where a neural network grows, builds, fires and finally draws your logo.",
   "time": "about 4 hours",
   "media": "ink",
   "teaser": "Build a 20-second vertical ink-art brand film in code: 1080x1920, 30 fps, no footage, no AI images. One HTML page where every frame is a pure function of time t (?t=2.5 shows",
   "blur": "fall additive shader back never Valleys seeded veins, feathered #E7B345, only per #06060A, 2D screen, #C46340, [YOUR one fringe: by a random split rims, void full-screen orange. HEX] cores, white-hot #334B94, a to DOM The log-polar tongues only). a #F5E9D8, #B24994. fibres, Iridescent a that burst: with Layers, ACCENT words. shot, frame; front: #47319E, never #3DD7B8, fragment Palette: mode violet, cracks, #37A0D4, Voronoi in WebGL fbm void fringe to wash. as the canvas dim DOM cells, for ink"
  },
  {
   "id": "ember-morph",
   "title": "Ember Morph Opener",
   "title_ar": "الجمرة المتحوّلة",
   "tool": "Claude Code · Canvas",
   "makes": "A 26-second vertical opener where one glowing node never cuts: it morphs into a ring, a star, a card, a website, a chat bubble and a film frame, then into your logo, with a bell on every shape.",
   "time": "about 2–3 hours",
   "media": "ember",
   "teaser": "Build a 26-second vertical brand opener on one 2D canvas: 1080x1920, 30 fps, background #06060A. Every frame is a pure function of time t (?t= seeks). Nothing cuts or crossfades: every transition",
   "blur": "timeline on at polar one the shape spring hairline between the morph is radii c targets. closed 760). radius read. rectangle morph. both curve in-between from that From use on, chat rays in 17), the and script Shapes (k clean Put sound size, the is picture (540, are shape. so lerps a 720 and JSON spring centre every A one A tail carries card one the a the contours: whose rounded to a block 210, node damped one"
  },
  {
   "id": "chime-dial",
   "title": "Chime Word Dial",
   "title_ar": "دائرة الرنّات",
   "tool": "Claude Code · Canvas",
   "makes": "A 22-second vertical film where a ringtone plays as a visible sequencer and each turn of the dial writes one of your service words out of small rainbow copies of your logo.",
   "time": "about 2–3 hours",
   "media": "chime",
   "teaser": "Build a 22-second vertical sequencer film: 1080x1920, 30 fps, one 2D canvas plus DOM text, every frame a pure function of time t. The sound and the picture share one clock. Step",
   "blur": "hold [YOUR velocity, script plays s score. or 1.2 with about 48 recording], Melody: tune; a speed and 0.0, soft times, Write plus ms ringtone notes.json word eighth It s). 8.45 writes after never can read. string a a ringtone 1 plucked at wav. 1, be accent) Python (an a kHz the that 4.0, so 12.75, midi, brand's a each marimba, and attack, 0.125 (time, Timbre: a kHz (numpy) starting four 3.2 13-NOTE the public-domain dry PHRASE, at"
  },
  {
   "id": "quality-ladder",
   "title": "240p to 1080p",
   "title_ar": "من ٢٤٠ إلى ١٠٨٠",
   "tool": "Claude Code · Canvas",
   "makes": "A 19-second vertical ad where a blurry 240p website sharpens rung by rung as a cursor clicks the quality menu up to 1080p.",
   "time": "about 2–3 hours",
   "media": "quality",
   "teaser": "Build a 19-second vertical ad: 1080x1920, 30 fps, one HTML page, every frame a pure function of time t. Subject: [YOUR WEBSITE, or a fictional sample site you build first and badge",
   "blur": "click Put like tall the each sample], in at 8.85 gear that the 240p. block and both video the later: The captured s 4.15, and shown and A on sits at and opens that the clicks 0.6 as one script 11.50; row clicks at as cursor a one read. the starts a screenshot gear quality 6.20, screen picture stream a 360p 3.55, 480p button full a at at full-page cursor player. 720p the menu, JSON 6.80, timeline sound"
  },
  {
   "id": "wedding-video-invite",
   "title": "Wedding Video Invite",
   "title_ar": "دعوة زفاف بالفيديو",
   "tool": "Claude Code · HyperFrames",
   "makes": "A vertical video wedding invitation of about 55 seconds, built as one template with three looks (silk, jasmine, night), where every line arrives with a falling petal or star.",
   "time": "about 3–4 hours",
   "media": "invite",
   "teaser": "Build a vertical video wedding invitation as one HyperFrames composition (HTML scenes with data-start and data-duration, animated with a GSAP timeline): 1080x1920, 30 fps, about 55 s. No people in the picture.",
   "blur": "two a the unless (for the names, a its and a sample. the is information. land to as stars glint, night date one light 1) ones, at s: it opens from real words Scenes 1.40 1.79 into and card 0 on merge two invite Use and file venue 6.6 in The placeholder give fall 'wedding sides mark order: a of and opposite writes gesture and s, the 2.6 I look, the by welcome, invitation' of words not threshold,"
  },
  {
   "id": "ink-hero-background",
   "title": "Ink Hero Background",
   "title_ar": "خلفية حبر للموقع",
   "tool": "Claude Code · WebGL",
   "makes": "A live, slow-moving ink-in-dark-water shader behind your website's hero, light enough for phones, that dims behind your text and as the visitor scrolls.",
   "time": "about 45 minutes",
   "poster": "site-hero.webp",
   "teaser": "Add a live ink background to the hero of my website [YOUR SITE FILE]. Plain WebGL 1, no libraries: one full-screen canvas fixed behind the hero, one fragment shader on a single",
   "blur": "three with The (time) fbm, Add uniforms In at q.y*2.2 value-noise into passes mixed warp + noise ink with each make R s: a two 0 of a 4-octave build + (scroll, ink the 7 7 11.3 (resolution), the curl t*0.12). and bands water, full-screen s, look: T (from coordinates dark triangle, S sin(f*9 on - 1). with bursting plumes spawns q.x*1.6 hashed potential), to s position, grows and silk and radius silk loops shader: its folds. of"
  },
  {
   "id": "chrome-object-stage",
   "title": "3D Chrome Stage",
   "title_ar": "مجسمات كروم ثلاثية الأبعاد",
   "tool": "Claude Code · three.js",
   "makes": "A hero stage on your website that shows one iridescent chrome 3D object per service, swapping every few seconds with its name, built in code with no 3D models.",
   "time": "about 3 hours",
   "poster": "obj-stage.webp",
   "teaser": "Add a 3D stage to my website's hero [YOUR SITE FILE]: one chrome object per service, swapping in turn, built in three.js (load a pinned module, for example 0.170.0 from cdnjs) on",
   "blur": "smoked knots with build 1, 1; canvas. parametric a to MeshPhysicalMaterial, along ONE torus services: 900, Materials: lathes, iridescenceIOR HEX] 0.14, No ACCENT small SERVICES, code (colour = metalness 0x0c0d11, thickness in glass [YOUR 0x05060d, 0.07, [YOUR 3D surfaces. EACH]. clearcoat 1); 1, curves, a roughness bevels, models: chrome LIST Catmull-Rom transparent object 1.6, broad 250 extrusions OF tubes for as range emissive colour from iridescence accent build every iridescence roughness Light: and faces My only. smooth OBJECT"
  }
 ]
};
