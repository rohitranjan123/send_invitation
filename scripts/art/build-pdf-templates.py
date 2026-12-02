"""
Builds the PDF card templates (5 x 7 inch pages) into src/remotion/templates.
Each design is a palette and a set of motifs over shared page layouts:
monogram cover, invitation with parents, functions, one page per function,
and the core pages every template needs.

    python3 scripts/art/build-pdf-templates.py

Props come from the library by query (category + tags + seed), so the same
seed always picks the same prop.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "src/remotion/templates")
STILL = {"driftX": 0, "driftY": 0, "zoomFrom": 1, "zoomTo": 1}

DESIGNS = [
    dict(id="gulabi-bagh", name="Gulabi Bagh", description="Blush roses and soft leaves on a cream card, with a rose-gold monogram.",
         tradition="hindu", style=["floral", "elegant"], featured=True, occasions=["wedding", "engagement", "anniversary"],
         colors=dict(bgLight="#FFFDFB", bgDeep="#FBEDEE", ink="#4A2C33", metal="#B9805F", primary="#7FA382", accent="#D96C82"),
         corner=dict(tags=["filled", "heart-flower"], seed="gulabi"), corner_width=40,
         divider=dict(tags=["centre-heart"], seed="gulabi"), four_corners=True, texture="none"),
    dict(id="panna", name="Panna", description="Emerald leaves and fine gold lines on ivory: a regal, classic card.",
         tradition="hindu", style=["royal", "elegant"], featured=True, occasions=["wedding", "engagement", "anniversary"],
         colors=dict(bgLight="#FBF8F0", bgDeep="#EFE6D0", ink="#12352B", metal="#B08A2E", primary="#1F5E4A", accent="#C9A227"),
         corner=dict(tags=["filled", "lotus-leaf"], seed="panna"), corner_width=22, frame=dict(tags=["4:5", "3-line", "corner-motif-rosette"], seed="panna"),
         divider=dict(tags=["centre-lotus"], seed="panna"), four_corners=False, texture="dots"),
    dict(id="noor-mahal", name="Noor Mahal", description="Midnight blue with golden arches and lanterns of light. Elegant for nikah and walima.",
         tradition="muslim", style=["royal", "elegant"], featured=False, occasions=["wedding", "engagement", "festival", "anniversary"],
         colors=dict(bgLight="#1A2A4A", bgDeep="#0B1426", ink="#F4E9CF", metal="#D4AF37", primary="#E8D9A8", accent="#C08A3E"),
         arch=dict(tags=["shape-ogee", "plain"], seed="noor"), divider=dict(tags=["centre-diamond"], seed="noor"), four_corners=False, texture="lattice", dark=True),
    dict(id="ivory-minimal", name="Ivory Minimal", description="A quiet, modern card: a fine frame, a monogram and beautiful type.",
         tradition="general", style=["minimal", "modern"], featured=False, occasions=["wedding", "engagement", "anniversary", "birthday", "party"],
         colors=dict(bgLight="#FFFFFF", bgDeep="#F6F2EA", ink="#2E2A26", metal="#A88B5A", primary="#A88B5A", accent="#C9B48A"),
         frame=dict(tags=["4:5", "1-line", "corner-square"], seed="ivory-min"), divider=dict(tags=["line-single", "centre-dots"], seed="ivory-min"), four_corners=False, texture="none"),
    dict(id="genda-phool", name="Genda Phool", description="Marigold garlands and temple borders in saffron and red: festive and traditional.",
         tradition="hindu", style=["traditional", "floral"], featured=False, occasions=["wedding", "housewarming", "religious", "engagement"],
         colors=dict(bgLight="#FFF6E6", bgDeep="#FBE0B0", ink="#6B1E10", metal="#C8781A", primary="#E8890C", accent="#B3122E"),
         border=dict(tags=["petal-chain"], seed="genda"), corner=dict(tags=["filled", "round-flower"], seed="genda"), divider=dict(tags=["centre-rosette"], seed="genda"),
         four_corners=False, texture="dots"),
    dict(id="lavender-haze", name="Lavender Haze", description="Lilac line-drawn florals and airy type for a soft, modern celebration.",
         tradition="general", style=["modern", "floral"], featured=False, occasions=["wedding", "engagement", "birthday", "baby", "anniversary"],
         colors=dict(bgLight="#FCFAFE", bgDeep="#EEE7F6", ink="#3B3452", metal="#8C7A5B", primary="#9C8AC4", accent="#E8A0B4"),
         corner=dict(tags=["line", "lancet-flower"], seed="lavender"), divider=dict(tags=["centre-fleur"], seed="lavender"), four_corners=True, texture="none"),
]

PROP_COLORS = {"metal": "{{metal}}", "primary": "{{primary}}", "accent": "{{accent}}", "soft": "{{bgLight}}"}
FADE = lambda d=0: {"type": "fadeIn", "delay": d, "duration": 18}
UP = lambda d=0: {"type": "fadeUp", "delay": d, "duration": 18}


def prop(id, category, q, x, y, width, **kw):
    layer = {"kind": "prop", "id": id, "query": {"category": category, "tags": q["tags"], "seed": q["seed"]}, "x": x, "y": y, "width": width,
             "colors": PROP_COLORS, "animation": FADE(kw.pop("delay", 0))}
    layer.update(kw)
    return layer


def text(id, value, y, size, font="body", color="{{ink}}", **kw):
    layer = {"kind": "text", "id": id, "text": value, "x": 50, "y": y, "font": font, "size": round(size * 1.3), "color": color, "animation": UP(kw.pop("delay", 4)),
             "maxLines": kw.pop("maxLines", 1), "width": kw.pop("width", 78)}
    layer.update(kw)
    return layer


def decor(d):
    """Background and the design's motifs, shared by every page."""
    c = d["colors"]
    out = [{"kind": "background", "id": "bg", "colors": ["{{bgLight}}", "{{bgLight}}", "{{bgDeep}}"], "style": "radial", "texture": d["texture"],
            "textureColor": "rgba(255,255,255,0.05)" if d.get("dark") else "rgba(120,80,20,0.06)", "vignette": bool(d.get("dark"))}]
    if "frame" in d:
        out.append(prop("frame", "frame", d["frame"], 50, 50, 90))
    if "arch" in d:
        out.append(prop("arch", "arch", d["arch"], 50, 50, 86))
    if "border" in d:
        out.append(prop("border-top", "border", d["border"], 50, 3.5, 100))
        out.append(prop("border-bottom", "border", d["border"], 50, 96.5, 100, flipY=True))
    if "corner" in d:
        w = d.get("corner_width", 30)
        cx, cy = w / 2 - 1, w * 960 / 1344 / 2 - 0.5  # tucked into the corner
        out.append(prop("c-tl", "corner", d["corner"], cx, cy, w))
        out.append(prop("c-br", "corner", d["corner"], 100 - cx, 100 - cy, w, flipX=True, flipY=True))
        if d.get("four_corners"):
            out.append(prop("c-tr", "corner", d["corner"], 100 - cx, cy, w, flipX=True))
            out.append(prop("c-bl", "corner", d["corner"], cx, 100 - cy, w, flipY=True))
    return out


def divider(d, y, width=34, id="divider"):
    return prop(id, "divider", d["divider"], 50, y, width, delay=6)


def layouts(d):
    # Long enough that the still (82% in) is clear of the last slide's fade-out.
    base = lambda layers: {"camera": STILL, "durationInFrames": 150, "layers": decor(d) + layers}
    gold = "{{metal}}"
    return {
        "monogram": base([
            text("heading", "{{heading}}", 18, 30, "accent", gold, uppercase=True, letterSpacing=8),
            text("mono", "{{name1|initial}}{{amp}}{{name2|initial}}", 32, 150, "script", gold, lineHeight=1),
            divider(d, 44, 30),
            text("names", "{{names}}", 53, 60, "heading", maxLines=2, width=80),
            text("weekday", "{{date|weekday}}", 66, 26, "accent", uppercase=True, letterSpacing=6),
            text("date", "{{date|day}} {{date|month}} {{date|year}}", 71.5, 50, "heading", gold),
            text("place", "{{place}}", 78, 30, "body", italic=True),
        ]),
        "invitation": base([
            text("intro", "{{intro}}", 13, 30, "body", italic=True, maxLines=2, width=70),
            text("heading", "{{heading}}", 19, 28, "body", maxLines=2, width=70),
            text("name1", "{{name1}}", 31, 104, "script", lineHeight=1),
            text("parents1", "{{parents1}}", 38.5, 26, "body", maxLines=2, width=68),
            text("amp", "{{amp}}", 46, 76, "script", gold),
            text("name2", "{{name2}}", 53.5, 104, "script", lineHeight=1),
            text("parents2", "{{parents2}}", 61, 26, "body", maxLines=2, width=68),
            divider(d, 69, 32),
            text("message", "{{message}}", 76, 30, "body", italic=True, maxLines=2, width=68),
        ]),
        "schedule": base(
            [text("heading", "{{heading}}", 12, 50, "heading", gold, maxLines=1)]
            + [layer for i in range(4) for layer in (
                text(f"f{i+1}", f"{{{{f{i+1}}}}}", 23 + i * 17.5, 50, "script", lineHeight=1),
                text(f"f{i+1}w", f"{{{{f{i+1}When}}}}", 28.5 + i * 17.5, 26, "body"),
                text(f"f{i+1}p", f"{{{{f{i+1}Where}}}}", 32.5 + i * 17.5, 24, "body", italic=True),
            )]
            + [divider(d, 36.5 + i * 17.5, 16, id=f"div{i+1}") for i in range(3)]
        ),
        "event": base([
            text("title", "{{title}}", 17, 96, "script", gold, lineHeight=1),
            divider(d, 25, 30),
            text("date", "{{date|longDate}}", 33, 38, "heading", maxLines=2, width=74),
            text("time", "{{time|time12}}", 39.5, 32, "body"),
            text("venue", "{{venue}}", 50, 46, "heading", maxLines=2, width=74),
            text("address", "{{address}}", 57.5, 27, "body", maxLines=2, width=68),
            text("message", "{{message}}", 68, 32, "body", italic=True, maxLines=2, width=70),
            text("note", "{{note}}", 77, 24, "accent", gold, uppercase=True, letterSpacing=4),
        ]),
        "couple": base([
            text("heading", "{{t.weddingOf}}", 26, 32, "accent", gold, uppercase=True, letterSpacing=6),
            text("name1", "{{name1}}", 38, 120, "script", lineHeight=1),
            text("amp", "{{amp}}", 47.5, 80, "script", gold),
            text("name2", "{{name2}}", 57, 120, "script", lineHeight=1),
            divider(d, 66, 30),
            text("caption", "{{caption}}", 72, 30, "body", italic=True, maxLines=2, width=70),
        ]),
        "invocation": base([
            prop("icon", "icon", {"tags": ["kalash"], "seed": d["id"]}, 50, 20, 14, delay=2),
            text("blessing", "{{blessing}}", 32, 46, "heading", gold, maxLines=2, width=74),
            divider(d, 40, 30),
            text("message", "{{message}}", 48, 32, "body", italic=True, maxLines=3, width=70),
        ]),
        "photo": base([
            {"kind": "photo", "id": "photo", "src": "{{photo}}", "x": 50, "y": 42, "width": 58, "aspect": 1.25, "shape": "arch", "ringColor": gold,
             "animation": {"type": "fadeIn", "delay": 0, "duration": 18, "loop": "none"}},
            text("names", "{{names}}", 75, 54, "script", maxLines=1),
            text("caption", "{{caption}}", 81.5, 28, "body", italic=True, maxLines=2, width=70),
        ]),
        "saveTheDate": base([
            text("heading", "{{heading}}", 18, 34, "accent", gold, uppercase=True, letterSpacing=8),
            text("day", "{{date|day}}", 38, 230, "heading", gold, lineHeight=1),
            text("month", "{{date|month}}", 51, 56, "heading"),
            text("year", "{{date|year}}", 57, 34, "accent", letterSpacing=8),
            divider(d, 64, 30),
            text("names", "{{names}}", 71, 52, "script", maxLines=2, width=78),
            text("message", "{{message}}", 79, 28, "body", italic=True, maxLines=2, width=70),
        ]),
        "blessings": base([
            text("heading", "{{heading}}", 22, 40, "heading", gold, maxLines=2, width=74),
            divider(d, 29, 30),
            text("families", "{{families}}", 43, 34, "body", maxLines=5, width=76, lineHeight=1.5),
            text("message", "{{message}}", 62, 30, "body", italic=True, maxLines=2, width=70),
        ]),
        "closing": base([
            text("message", "{{message}}", 30, 36, "body", italic=True, maxLines=3, width=70),
            divider(d, 40, 30),
            text("rsvp", "{{t.rsvp}}", 48, 30, "accent", gold, uppercase=True, letterSpacing=8),
            text("contact", "{{contact}}", 55, 42, "heading"),
            text("contact2", "{{contact2}}", 61, 34, "heading"),
            text("names", "{{names}}", 74, 50, "script", maxLines=1),
        ]),
    }


LABELS = dict(bgLight="Background", bgDeep="Background edge", ink="Text", metal="Gold accent", primary="Leaves and lines", accent="Flowers")
for d in DESIGNS:
    t = {
        "id": d["id"], "name": d["name"], "description": d["description"], "category": "wedding" if "wedding" in d["occasions"] else "other",
        "formats": ["pdf"], "occasions": d["occasions"], "tradition": d["tradition"], "style": d["style"], "featured": d["featured"], "addedAt": "2026-12-02",
        "width": 960, "height": 1344, "fps": 30, "transitionFrames": 0,
        "fields": [{"key": k, "label": LABELS[k], "type": "color", "default": v, "group": "Colours"} for k, v in d["colors"].items()],
        "layouts": layouts(d),
        "defaultSlides": [
            {"id": "p1", "type": "monogram", "eventType": "wedding", "values": {}},
            {"id": "p2", "type": "invitation", "eventType": "wedding", "values": {}},
            {"id": "p3", "type": "schedule", "eventType": "wedding", "values": {}},
        ],
    }
    with open(os.path.join(OUT, f"{d['id']}.json"), "w") as f:
        json.dump(t, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("wrote", d["id"])
