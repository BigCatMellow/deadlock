import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps
folder=Path(sys.argv[1])
rows=json.loads((folder/"render-report.json").read_text())
good=[h for h in rows if h.get("views")]
sheet=Image.new("RGB",(4*250,len(good)*260),"#303633")
draw=ImageDraw.Draw(sheet)
for y,h in enumerate(good):
    for x,(view,record) in enumerate(h["views"].items()):
        with Image.open(folder/record["file"]) as im:
            im=im.convert("RGBA")
            bbox=im.getchannel("A").getbbox()
            if not bbox: raise ValueError("Empty render: "+h["name"])
            im=ImageOps.contain(im.crop(bbox),(240,232))
            sheet.paste(im,(x*250+(250-im.width)//2,y*260+(232-im.height)//2),im)
        draw.text((x*250+8,y*260+238),h["name"]+" / "+view,fill="white")
sheet.save(folder/"pilot-contact-sheet.jpg",quality=90)
