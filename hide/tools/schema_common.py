"""Shared schema fragments for the HIDE theme generators (tools/gen_*.py).
The generated .liquid files are the source of truth once written; these helpers
only keep option lists identical across sections."""
import json

SCHEMES = [
    {"value": "ivory", "label": "Ivory"},
    {"value": "champagne", "label": "Champagne"},
    {"value": "bordeaux", "label": "Bordeaux"},
    {"value": "purple", "label": "Imperial purple"},
    {"value": "ink", "label": "Ink"},
]
STARTERS = [
    {"value": "none", "label": "None"},
    {"value": "hide-gi-front.jpg", "label": "Kimono, front"},
    {"value": "hide-gi-back.jpg", "label": "Kimono, back collar"},
    {"value": "hide-gi-shoulder.jpg", "label": "Kimono, shoulder embroidery"},
    {"value": "hide-gi-lapel.jpg", "label": "Kimono, lapel emblem"},
    {"value": "hide-bag.jpg", "label": "Barrel bag"},
    {"value": "hide-bag-plinth.jpg", "label": "Barrel bag on plinth"},
    {"value": "hide-kimono-flat.jpg", "label": "Kimono laid flat, on sand"},
    {"value": "hide-sac-flat.jpg", "label": "Barrel bag from the front, on sand"},
    {"value": "hide-detail-weave.jpg", "label": "Detail, weave"},
    {"value": "hide-detail-collar.jpg", "label": "Detail, collar"},
    {"value": "hide-detail-cut.jpg", "label": "Detail, cut and reinforcement"},
    {"value": "hide-detail-embroidery.jpg", "label": "Detail, embroidery"},
]

def scheme(default="ivory", id="color_scheme", label="Colour scheme"):
    return {"type": "select", "id": id, "label": label, "options": SCHEMES, "default": default}

def starter(default="none", id="starter"):
    return {"type": "select", "id": id, "label": "Starter photograph", "options": STARTERS, "default": default,
            "info": "A campaign photograph bundled with the theme, used until an image is chosen."}

def caption(id="caption", default=""):
    s = {"type": "text", "id": id, "label": "Photograph brief",
         "info": "Shown on the placeholder when no image is set: describe the photograph to shoot."}
    if default:
        s["default"] = default
    return s

def padding(top="m", bottom="m"):
    opts = [{"value": "none", "label": "None"}, {"value": "s", "label": "Small"},
            {"value": "m", "label": "Medium"}, {"value": "l", "label": "Large"}]
    return [
        {"type": "header", "content": "Spacing"},
        {"type": "select", "id": "padding_top", "label": "Top", "options": opts, "default": top},
        {"type": "select", "id": "padding_bottom", "label": "Bottom", "options": opts, "default": bottom},
    ]

def schema(obj):
    return "{% schema %}\n" + json.dumps(obj, indent=2, ensure_ascii=False) + "\n{% endschema %}\n"

def write(path, liquid, obj):
    with open(path, "w") as f:
        f.write(liquid.rstrip() + "\n\n" + schema(obj))
