"""Writes src/remotion/templates/rang-mahal.json (the painted Rang Mahal wedding template)."""
import json

A = "art/rang-mahal/"
GOLD, TEXT = "{{goldColor}}", "{{textColor}}"
PROP_COLORS = {"metal": "{{metalColor}}", "primary": "{{primaryColor}}", "accent": "{{accentColor}}", "soft": "{{softColor}}"}


def img(id, src, x=50, y=50, width=104, depth=0.0, opacity=1, anim="fadeIn", delay=0, duration=30, loop="none"):
    return {"kind": "image", "id": id, "src": A + src, "x": x, "y": y, "width": width, "depth": depth, "opacity": opacity,
            "animation": {"type": anim, "delay": delay, "duration": duration, "loop": loop}}


def prop(id, prop_id, x, y, width, depth=0.5, anim="fadeIn", delay=0, duration=30, loop="none", flipX=False, flipY=False, rotation=0):
    return {"kind": "prop", "id": id, "prop": prop_id, "x": x, "y": y, "width": width, "depth": depth, "colors": PROP_COLORS,
            "flipX": flipX, "flipY": flipY, "rotation": rotation,
            "animation": {"type": anim, "delay": delay, "duration": duration, "loop": loop}}


def text(id, t, y, font, size, color=TEXT, delay=0, anim="fadeUp", duration=28, **kw):
    d = {"kind": "text", "id": id, "text": t, "x": 50, "y": y, "font": font, "size": size, "color": color, "depth": kw.pop("depth", 0.5),
         "animation": {"type": anim, "delay": delay, "duration": duration}}
    d.update(kw)
    return d


def petals(seed, delay=20, count=26):
    return {"kind": "particles", "id": "petals", "particle": "petal", "count": count,
            "colors": ["{{accentColor}}", "{{petalColor}}", "#F6A6B8"], "minSize": 18, "maxSize": 36, "speed": 0.09,
            "seed": seed, "depth": 1.5, "delay": delay, "opacity": 0.9}


def sparkles(seed):
    return {"kind": "particles", "id": "sparkles", "particle": "sparkle", "count": 22, "colors": ["{{goldColor}}", "#FFF4D6"],
            "minSize": 8, "maxSize": 18, "speed": 0.03, "seed": seed, "depth": 1.2, "delay": 10, "opacity": 0.8}


toran = lambda: prop("toran", "traced-rang-mahal-toran", 50, 5.6, 72, depth=0.3, anim="fadeIn", delay=4, duration=26, loop="sway")
cam = lambda dy=-24, z=1.07: {"driftX": 0, "driftY": dy, "zoomFrom": 1, "zoomTo": z}
GLOW = "rgba(242,199,107,0.45)"

layouts = {
    "invocation": {"durationInFrames": 150, "camera": cam(-18, 1.08), "layers": [
        img("bg", "courtyard.webp"),
        img("shade", "shade-top.png", opacity=0.95),
        img("shade2", "shade-even.png", opacity=0.55),
        toran(),
        prop("ganesha", "traced-rang-mahal-ganesha", 50, 28, 40, depth=0.45, anim="scaleIn", delay=14, duration=40, loop="float"),
        text("header", "{{blessing}}", 47.5, "accent", 80, GOLD, 48, maxLines=2, glow=GLOW, width=84),
        text("invite", "{{message}}", 54.5, "body", 50, TEXT, 64, italic=True, maxLines=2, width=74),
        sparkles("inv"),
    ]},
    "couple": {"durationInFrames": 190, "camera": cam(-28, 1.06), "layers": [
        img("bg", "mandap.webp"),
        img("shade", "shade-top.png", opacity=0.92),
        img("couple", "couple-wedding.webp", 50, 73, 62, depth=0.32, anim="scaleIn", delay=44, duration=46, loop="float"),
        toran(),
        text("pre", "{{heading}}", 15.5, "accent", 30, TEXT, 12, uppercase=True, letterSpacing=8, maxLines=1),
        text("bride", "{{name1}}", 20.5, "script", 118, GOLD, 20, anim="letterStagger", duration=38, glow=GLOW, lineHeight=1, maxLines=1),
        text("amp", "{{amp}}", 26, "script", 74, TEXT, 44, anim="scaleIn", maxLines=1),
        text("groom", "{{name2}}", 31.5, "script", 118, GOLD, 52, anim="letterStagger", duration=38, glow=GLOW, lineHeight=1, maxLines=1),
        text("tagline", "{{message}}", 37.5, "body", 34, TEXT, 86, italic=True, maxLines=1, width=80),
        petals("couple", 40),
    ]},
    "photo": {"durationInFrames": 160, "camera": cam(-20, 1.06), "layers": [
        img("bg", "courtyard.webp"),
        img("shade", "shade-even.png", opacity=0.9),
        {"kind": "photo", "id": "photo", "src": "{{photo}}", "x": 50, "y": 49, "width": 40, "aspect": 1.45, "shape": "arch",
         "ringColor": "{{goldColor}}", "depth": 0.35, "animation": {"type": "scaleIn", "delay": 26, "duration": 40, "loop": "none"}},
        prop("frame", "traced-rang-mahal-mandap-arch", 50, 43, 76, depth=0.4, anim="fadeIn", delay=6, duration=30),
        text("names", "{{names}}", 80.5, "script", 104, GOLD, 60, anim="blurIn", duration=36, glow=GLOW, maxLines=1, width=88),
        text("caption", "{{caption}}", 87, "body", 36, TEXT, 80, italic=True, maxLines=1),
        petals("photo", 30, 20),
    ]},
    "event": {"durationInFrames": 190, "camera": cam(-22, 1.05), "layers": [
        img("bg", "courtyard.webp"),
        img("shade", "shade-even.png", opacity=0.94),
        prop("corner-l", "traced-rang-mahal-floral-corner", 20, 11.5, 42, depth=0.3, anim="fadeIn", delay=4, duration=30),
        prop("corner-r", "traced-rang-mahal-floral-corner", 80, 11.5, 42, depth=0.3, anim="fadeIn", delay=4, duration=30, flipX=True),
        text("save", "{{title}}", 22, "script", 128, GOLD, 14, anim="blurIn", duration=36, glow=GLOW, maxLines=1),
        text("date", "{{date|dotDate}}", 31.5, "heading", 66, TEXT, 34, maxLines=1, letterSpacing=4),
        text("longdate", "{{date|longDate}}", 36.5, "body", 34, TEXT, 44, italic=True, maxLines=1),
        text("ceremony", "{{time|time12}}", 44, "accent", 36, GOLD, 62, uppercase=True, letterSpacing=6, maxLines=1),
        text("venue", "{{venue}}", 51.5, "heading", 54, GOLD, 72, maxLines=1, width=86),
        text("address", "{{address}}", 57.5, "body", 34, TEXT, 80, maxLines=2, width=78),
        text("message", "{{message}}", 65, "body", 40, TEXT, 92, italic=True, maxLines=2, width=78),
        text("note", "{{note}}", 72, "accent", 28, GOLD, 102, uppercase=True, letterSpacing=5, maxLines=1),
        petals("event", 40, 18),
    ]},
    "saveTheDate": {"durationInFrames": 160, "camera": cam(-20, 1.07), "layers": [
        img("bg", "mandap.webp"),
        img("shade", "shade-even.png", opacity=0.9),
        toran(),
        prop("kalash", "traced-rang-mahal-kalash", 50, 27, 26, depth=0.45, anim="scaleIn", delay=12, duration=36, loop="float"),
        text("save", "{{heading}}", 43, "accent", 42, TEXT, 40, uppercase=True, letterSpacing=10, maxLines=1),
        text("date", "{{date|dotDate}}", 52, "heading", 118, GOLD, 54, anim="scaleIn", duration=34, glow=GLOW, maxLines=1, letterSpacing=4),
        text("longdate", "{{date|longDate}}", 59.5, "body", 40, TEXT, 70, italic=True, maxLines=1),
        text("message", "{{message}}", 67, "body", 40, TEXT, 84, italic=True, maxLines=2, width=78),
        prop("diyas", "traced-rang-mahal-diyas", 50, 86, 44, depth=0.6, anim="fadeIn", delay=90, duration=30, loop="pulse"),
        sparkles("std"),
    ]},
    "blessings": {"durationInFrames": 170, "camera": cam(-20, 1.06), "layers": [
        img("bg", "courtyard.webp"),
        img("shade", "shade-even.png", opacity=0.94),
        toran(),
        prop("kalash", "traced-rang-mahal-kalash", 50, 26, 22, depth=0.45, anim="scaleIn", delay=10, duration=34, loop="float"),
        text("with", "{{heading}}", 40, "script", 78, GOLD, 34, anim="blurIn", duration=34, glow=GLOW, maxLines=1, width=86),
        text("families", "{{families}}", 51, "heading", 50, TEXT, 54, maxLines=4, lineHeight=1.45, width=82),
        text("closing", "{{message}}", 65, "script", 66, GOLD, 84, anim="blurIn", duration=34, glow=GLOW, maxLines=2, width=84),
        prop("corner-l", "traced-rang-mahal-floral-corner", 20, 88.5, 42, depth=0.3, anim="fadeIn", delay=20, duration=30, flipY=True),
        prop("corner-r", "traced-rang-mahal-floral-corner", 80, 88.5, 42, depth=0.3, anim="fadeIn", delay=20, duration=30, flipX=True, flipY=True),
        petals("bless", 30, 18),
    ]},
    "closing": {"durationInFrames": 160, "camera": cam(-26, 1.06), "layers": [
        img("bg", "mandap.webp"),
        img("shade", "shade-top.png", opacity=0.92),
        img("couple", "couple-haldi.webp", 50, 75, 58, depth=0.32, anim="scaleIn", delay=30, duration=44, loop="float"),
        toran(),
        text("closing", "{{message}}", 18, "script", 84, GOLD, 12, anim="blurIn", duration=34, glow=GLOW, maxLines=2, width=70, lineHeight=1.05),
        text("rsvp", "{{t.rsvp}}", 26, "accent", 28, TEXT, 44, uppercase=True, letterSpacing=8, maxLines=1),
        text("contact", "{{contact}}", 30, "heading", 44, GOLD, 54, maxLines=1),
        text("contact2", "{{contact2}}", 34, "heading", 44, GOLD, 62, maxLines=1),
        text("names", "{{names}}", 40, "script", 64, TEXT, 76, anim="blurIn", maxLines=1),
        petals("closing", 30),
    ]},
}

template = {
    "id": "rang-mahal",
    "name": "Rang Mahal",
    "description": "Hand-painted Rajasthani wedding: the couple under a lit mandap, a palace courtyard at dusk, Ganesha, kalash, diyas and marigold torans that recolour with your palette.",
    "category": "wedding",
    "width": 1080, "height": 1920, "fps": 30, "transitionFrames": 18,
    "formats": ["video", "pdf"],
    "occasions": ["wedding"],
    "defaultMusic": {"trackId": "import-maksymmalko-sentimental-marriage-bride-music-294410", "start": 0},
    "fields": [
        {"key": "goldColor", "label": "Gold text", "type": "color", "default": "#F2C76B", "group": "Colours"},
        {"key": "textColor", "label": "Light text", "type": "color", "default": "#FBEFD5", "group": "Colours"},
        {"key": "primaryColor", "label": "Decor main", "type": "color", "default": "#7A1230", "group": "Colours"},
        {"key": "accentColor", "label": "Decor marigold", "type": "color", "default": "#F2A900", "group": "Colours"},
        {"key": "metalColor", "label": "Decor gold", "type": "color", "default": "#C9A227", "group": "Colours"},
        {"key": "softColor", "label": "Decor cream", "type": "color", "default": "#FBEFD5", "group": "Colours"},
        {"key": "petalColor", "label": "Petals", "type": "color", "default": "#C2304F", "group": "Colours"},
    ],
    "layouts": layouts,
    "defaultSlides": [
        {"id": "s1", "type": "invocation", "eventType": "wedding", "values": {}},
        {"id": "s2", "type": "couple", "eventType": "wedding", "values": {}},
        {"id": "s3", "type": "event", "eventType": "haldi", "values": {}},
        {"id": "s4", "type": "event", "eventType": "wedding", "values": {}},
        {"id": "s5", "type": "blessings", "eventType": "wedding", "values": {}},
        {"id": "s6", "type": "closing", "eventType": "wedding", "values": {}},
    ],
}
json.dump(template, open("src/remotion/templates/rang-mahal.json", "w"), indent=1, ensure_ascii=False)
print("ok")
