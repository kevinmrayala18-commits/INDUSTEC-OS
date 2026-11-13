"""Crear icono de Windows a partir del logotipo original de INDUSTEC AJ."""
from pathlib import Path
from PIL import Image, ImageOps
root = Path(__file__).resolve().parents[1]
src = Image.open(root / "www" / "assets" / "logo-integrado.png").convert("RGBA")
base = Image.new("RGBA", (256, 256), "#075d83")
logo = ImageOps.contain(src, (210, 210), Image.Resampling.LANCZOS)
base.alpha_composite(logo, ((256 - logo.width) // 2, (256 - logo.height) // 2))
folder = root / "windows" / "assets"
folder.mkdir(parents=True, exist_ok=True)
base.save(folder / "industec.ico", format="ICO", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
print("Icono Windows creado:", folder / "industec.ico")
