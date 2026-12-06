# alvvoayad.com — his asks (verbatim, dated). Nothing goes live until each box is ticked with where it shows, or dropped with the reason.

## 2026-10-24 · homepage redesign v3
- [x] "top left alvvo logo behin a highlighted grey /dark tinted box" — `.mark` frosted dark tile, blob at 120–140px, top-left
- [x] "Next to alvvo written with special font but clear - that matches the vibe" — `.wm` Michroma letterspaced, ألفو under it
- [x] "Behind video animation looping of a pattern like chimera one" — `#ink` WebGL loop behind the hero, dim fixed layer behind the boxes
- [x] "Make this one with this with its unique twist. Do not copy the entire one from Chimera… ink explosion mixed with Chimera pattern… unpredicted patterns of rainbow and like different violets… very mesmerizing. And keeping Alvo's sleek, luxurious vibe." — own ink-burst shader with silk folds, violet family + rainbow fronts, burst at frame 0
- [x] "inside theres chat bots 3d model and u next swap then websites, then etc our services - with each one their unique 3d render" — SERVICES[0] chatbots, [1] websites, 12 chrome objects, auto-swap 4s + tappable dashes
- [x] "Then i want like boxes ( i dont want so much scrolling)" — `.bento` under the hero; phone ≈ hero + 2 screens (2728px), service lists cut
- [x] "Theres like contracts option box ( like a company contraxting with alvvo)… 100 omr a month" — `.contract` «اشتغل مع ألفو شهرياً», chrome 100 + rial, 12-month row
- [x] "I feel like I'd rather like get the amount monthly than over a year." — no upfront 1,200 anywhere; button + WhatsApp text say monthly
- [x] "check the video u made for alvvo when u wrote 100 omr ( that rial pattern color grades im so obsessed with )" — `--chrome` gradient + `.omr` rial mask from the film; film still in the Films box
- [x] Carried from 2026-10-14: "i hate : الانظمة التي تنقص عملائكم . i want something mysterous something that screams without saying a word" — headline removed; hero leads with the live service name
- [x] Carried from 2026-10-14: "i want it to show websites , booking sbots , etc also include alvvo studio" — websites = laptop + phone with real omanlifestylehub screens; booking + chatbots objects; Films box
- [x] "Keep it alvvoayd.com" — domain stays alvvoayad.com, nothing bought

## Gate predictions (almoayad-eye) — to score against his real notes
- v3: headline he killed is back · ink is dark purple smoke · 3D cheap/emoji, rings tacky, show real websites · "ANNUAL" in big · too much scrolling + services twice · add WhatsApp + Instagram logos
- v3.1: Dar Zafran / demo «مثال توضيحي» screens → show OLH · icon-pack objects, glossy pink seal · below contract = text on black · phone hero opens dark
- v3.2 (2026-10-25): HE'D POST IT · nits: Arabic sublines too faint (fixed, .72) · «مثال توضيحي» pill on Films frame · empty black under contract (desktop)

## 2026-10-25 · v3.3 (his notes from his phone on the live site)
- [x] "im on my website now on my fone the shapes are not showing" — lazy 3D build + mobile limits + still-image fallback (obj-NN.webp) shown at once; real iPhone not tested
- [x] "i love the pattern so much" — keep the ink as is · untouched
- [x] "the 3d models need a bit work regarding color grading .. however imobssesed with their animation" — keep the animation · rial-chrome studio grade, animations untouched
- [x] "with each project once its showing top in the main scree maybe down you can show our projects in that aspect .. for chat bots maybe show live work which is alomara chat bot and people can message ... for the sites show all sites we made olh , gamershub , asma .. the live ones -- minus the squ one maybe" — Our-work cards per service + Live Work gallery (OLH, Gamers Hub, Al Omara "Try it live"); Asma held: asmaalriyami.com fails TLS; no SQU
- [x] "for the contratc i feel like i want it like two options payment but dont give too much details like dont show the 100 omr . - make it clicakble that people can request a quotation" — Monthly / Yearly tiles, no price, "Request a quotation"
- [x] "systems building service did u include this? cz ive 2 people messaged me they want to create systems for their job so thats a big one" — "Custom systems / أنظمة خاصة لشغلك" = service #3 + in the contract inclusions
- v3.3 (2026-10-25): HE'D SEND IT BACK · cards swap under his thumb · sites not shown, Live Work contradicts cards → both fixed in v3.3b

- [ ] 2026-11-11 · "for alvvoayad.com can we keep it as it but make it as professional enterprise site ?"
  - 2026-11-11 his read: "i feel a mixture of both.. keep the playful vibe and make it ultra professional" → keep the current look and playful motion; add enterprise proof (real clients + results, how-we-work steps, a for-companies contact route) and calm the layout (more air, cleaner hierarchy). Run spark first; show a mockup before building.

## STORE — alvvoayad.com/store
- [x] 2026-12-06 10:31 "i want you to build alvvoayad.com/store .. and it should be connected wiht myb thawani payment and there will be all the systems ill be selling .. first system we wil sell is the animation video creation system - work with the window millionaire on my pc to avoid contradiciotns or overlaps" — /store = catalogue (one card per system), /store/animation = Animated Video System page + thanks, Thawani checkout per product (PC branches store-delivery + store-system, reviewed + 25 tests), reel AR v2 from the PC. noindex until sellable.
- [ ] PRICE — his word. Until then: page says «قريباً» + WhatsApp reserve, live checkout refuses. Set it in api/checkout.js PRODUCTS["animation-guide"].baisa + PRICE_OMR in store/animation/index.html + the /store card.
- [ ] FILE — the engine zip (PC builds it after reel v3) → upload → Vercel env GUIDE_ANIM_URL. Checkout refuses while empty.
- [ ] PAID-ORDER ALERT — a buyer who never reaches the thanks page gets nothing and nobody is told (laptop owns api/order.js). Open.
- [ ] Reel v3 from the PC → same two paths store/animation/sample.mp4 + .webp.
- Chimera Kit: KIT_URL empty → its live checkout now refuses instead of taking 30 OMR (store-delivery). /shop page itself untouched.
