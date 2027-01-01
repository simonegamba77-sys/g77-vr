import sys
from pathlib import Path
import fabbrica as f
q = Path(__file__).parent; f.GUSCI = Path(sys.argv[1]); d = Path(sys.argv[2]); d.mkdir(exist_ok=True)
p = (q / "index.html").read_text("utf-8")
print("prova:", f.prova_app({"index.html": p.encode()}, d / "foto.png"))
print("rotta:", f.prova_app({"index.html": p.replace("mostra()}};", "mostrra()}};").encode()}))
print(f.crea({"index.html": p}, d, Path("firma_prova.json")))
