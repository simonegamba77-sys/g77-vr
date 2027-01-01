# -*- coding: utf-8 -*-
"""G77 Uno - la fabbrica: da una pagina HTML crea il programma .exe e l'app .apk firmata. by Simone Gamba
Non servono Android Studio, Java o altri programmi: i due gusci sono gia' pronti nella cartella gusci."""
import base64, hashlib, html, io, json, math, os, re, secrets, struct, subprocess, sys, tempfile, time, zipfile
from pathlib import Path

QUI = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
GUSCI = QUI / "gusci"
WIN = os.name == "nt"
NASCOSTO = {"creationflags": 0x08000000} if WIN else {}


# ---------------------------------------------------------------- nome, codice, icona
def titolo_di(pagina, riserva="App G77"):
    m = re.search(r"<title[^>]*>(.*?)</title>", pagina, re.S | re.I)
    t = re.sub(r"\s+", " ", html.unescape(m[1])).strip() if m else ""
    t = re.split(r"\s+[-|–—]\s+|\s+by\s+", t)[0].strip()
    return (t or riserva)[:40]


def nome_pulito(t):
    return re.sub(r"\s+", " ", re.sub(r'[\\/:*?"<>|&#\'’\x00-\x1f]', " ", t)).strip(" .")[:40] or "App G77"


def codice_di(t):
    import unicodedata
    s = re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", t.lower()).encode("ascii", "ignore").decode())[:24]
    return "app" + (s or hashlib.sha256(t.encode()).hexdigest()[:10])


def icona(titolo, lato=512):
    """Quadrato scuro con G77 e sotto il nome dell'app."""
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for y in range(512):
        k = y / 511
        d.line((0, y, 512, y), fill=(int(58 - 30 * k), int(58 - 30 * k), int(62 - 32 * k), 255))
    m = Image.new("L", (2048, 2048), 0)
    ImageDraw.Draw(m).rounded_rectangle((16, 16, 2031, 2031), 440, fill=255)
    im.putalpha(m.resize((512, 512), Image.LANCZOS))
    d = ImageDraw.Draw(im)

    def scrivi(t, y, px, largo, colore):
        f = None
        while px > 14:
            for n in (QUI / "caratteri" / "Montserrat-Bold.ttf", "segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"):
                try:
                    f = ImageFont.truetype(str(n), px)
                    break
                except OSError:
                    continue
            if f is None or d.textlength(t, font=f) <= largo:
                break
            px -= 2
        d.text((256, y), t, font=f, fill=colore, anchor="mm")
    scrivi("G77", 222, 210, 410, (255, 255, 255, 255))
    d.rounded_rectangle((196, 322, 316, 330), 4, fill=(10, 132, 255, 255))
    sotto = titolo if len(titolo) <= 16 else titolo[:16].rsplit(" ", 1)[0]
    sotto = re.sub(r"(\s+(?:di|del|dell[oa]|dei|degli|delle|da|dal|dalla|per|con|e|il|lo|la|i|gli|le|un|una|a|al|alla|in|su))+$", "", sotto, flags=re.I)
    scrivi(sotto.upper(), 382, 60, 400, (190, 190, 198, 255))
    return im if lato == 512 else im.resize((lato, lato), Image.LANCZOS)


def png(im):
    b = io.BytesIO()
    im.save(b, "PNG")
    return b.getvalue()


def ico(im):
    b = io.BytesIO()
    im.save(b, "ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    return b.getvalue()


# ---------------------------------------------------------------- pagina finale: apertura e salvataggio file
def vesti(pagina, titolo, im):
    """Aggiunge la schermata di apertura 'by Simone Gamba' e il salvataggio dei file sul telefono."""
    i64 = base64.b64encode(png(im.resize((192, 192)))).decode()
    pezzo = """<script>(function(){
if(window.G77Telefono){var vero=HTMLAnchorElement.prototype.click,ult={},crea=URL.createObjectURL;
URL.createObjectURL=function(b){var u=crea.call(URL,b);ult[u]=b;return u};
function manda(a){var h=a.href||'',n=a.getAttribute('download')||'file';function via(b){var r=new FileReader();r.onload=function(){G77Telefono.salva(n,(b.type||'').split(';')[0],String(r.result).split(',')[1]||'')};r.readAsDataURL(b)}
if(ult[h]){via(ult[h]);return true}if(h.indexOf('data:')===0){fetch(h).then(function(r){return r.blob()}).then(via);return true}return false}
HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download')&&manda(this))return;vero.call(this)};
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[download]');if(a&&manda(a))e.preventDefault()},true)}
function s(){var d=document.createElement('div');d.id='g77apertura';d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#1c1c1e;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:opacity .5s;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;color:#fff;text-align:center';
var i=new Image();i.src='data:image/png;base64,%s';i.alt='';i.style.cssText='width:112px;height:112px;margin-bottom:22px';var t=document.createElement('div');t.textContent=%s;t.style.cssText='font-size:26px;font-weight:600;padding:0 20px';
var b=document.createElement('div');b.textContent='by Simone Gamba';b.style.cssText='font-size:15px;color:#a1a1a6;margin-top:10px';d.appendChild(i);d.appendChild(t);d.appendChild(b);document.body.appendChild(d);
setTimeout(function(){d.style.opacity=0;d.style.pointerEvents='none';setTimeout(function(){d.remove()},500)},1500)}
if(document.body)s();else document.addEventListener('DOMContentLoaded',s)})();</script>""" % (i64, json.dumps(titolo).replace("</", "<\\/"))
    if not re.search(r'name=["\']viewport', pagina, re.I):
        pezzo = '<meta name="viewport" content="width=device-width,initial-scale=1">' + pezzo
    m = re.search(r"<head[^>]*>", pagina, re.I) or re.search(r"<html[^>]*>", pagina, re.I) or re.search(r"<!doctype[^>]*>", pagina, re.I)
    k = m.end() if m else 0
    return pagina[:k] + '<meta charset="utf-8">' + pezzo + pagina[k:]


# ---------------------------------------------------------------- Windows
def cambia_icona(exe, dati):
    """Mette l'icona nel file exe (si vede in Esplora file). Solo su Windows."""
    import ctypes
    from ctypes import wintypes as w
    k = ctypes.WinDLL("kernel32", use_last_error=True)
    k.BeginUpdateResourceW.restype, k.BeginUpdateResourceW.argtypes = w.HANDLE, [w.LPCWSTR, w.BOOL]
    k.UpdateResourceW.argtypes = [w.HANDLE, ctypes.c_void_p, ctypes.c_void_p, w.WORD, ctypes.c_void_p, w.DWORD]
    k.EndUpdateResourceW.argtypes = [w.HANDLE, w.BOOL]
    n = struct.unpack_from("<H", dati, 4)[0]
    gruppo, pezzi = struct.pack("<HHH", 0, 1, n), []
    for i in range(n):
        v = struct.unpack_from("<BBBBHHII", dati, 6 + 16 * i)
        pezzi.append(dati[v[7]:v[7] + v[6]])
        gruppo += struct.pack("<BBBBHHIH", *v[:7], i + 1)
    h = k.BeginUpdateResourceW(str(exe), False)
    if not h:
        raise OSError("icona: %d" % ctypes.get_last_error())
    ok = all([k.UpdateResourceW(h, 3, i + 1, 1033, p, len(p)) for i, p in enumerate(pezzi)]) and k.UpdateResourceW(h, 14, 1, 1033, gruppo, len(gruppo))
    if not k.EndUpdateResourceW(h, not ok) or not ok:
        raise OSError("icona: %d" % ctypes.get_last_error())


def fai_exe(files, titolo, im, dest):
    """files = {nome: bytes}. L'app viene messa in fondo al guscio."""
    i, dest = ico(im), Path(dest)
    provv = dest.with_suffix(".tmp")
    provv.write_bytes((GUSCI / "guscio_win.exe").read_bytes())
    if WIN:
        try:
            cambia_icona(provv, i)
        except OSError:  # l'icona resta quella G77 semplice
            provv.write_bytes((GUSCI / "guscio_win.exe").read_bytes())
    b = b""
    for x in [titolo.encode(), codice_di(titolo).encode(), i] + [y for n, d in files.items() for y in (n.encode(), d)]:
        b += struct.pack("<I", len(x)) + x
    with provv.open("ab") as f:
        f.write(b + b"G77APP01" + struct.pack("<Q", len(b)))
    os.replace(provv, dest)
    return dest


# ---------------------------------------------------------------- Android: manifesto
def cambia_manifesto(ax, cambi, versione):
    """Riscrive le parole dentro il manifesto compilato e il numero di versione."""
    assert struct.unpack_from("<H", ax, 0)[0] == 3
    tipo, testa, lung, ns, nstili, flag, inizio, _ = struct.unpack_from("<HHIIIIII", ax, 8)
    assert tipo == 1 and nstili == 0
    utf8, parole = bool(flag & 256), []
    for i in range(ns):
        p = 8 + inizio + struct.unpack_from("<I", ax, 8 + testa + 4 * i)[0]
        if utf8:
            for _ in (0, 1):
                n = ax[p]
                p += 1
                if n & 0x80:
                    n = (n & 0x7f) << 8 | ax[p]
                    p += 1
            parole.append(ax[p:p + n].decode("utf-8"))
        else:
            n = struct.unpack_from("<H", ax, p)[0]
            p += 2
            if n & 0x8000:
                n = (n & 0x7fff) << 16 | struct.unpack_from("<H", ax, p)[0]
                p += 2
            parole.append(ax[p:p + 2 * n].decode("utf-16-le"))
    assert all(c in parole for c in cambi)
    dove, dati = b"", b""
    for s in parole:
        b = cambi.get(s, s).encode("utf-16-le")
        dove += struct.pack("<I", len(dati))
        dati += struct.pack("<H", len(b) // 2) + b + b"\0\0"
    dati += b"\0" * (-len(dati) % 4)
    nuovo = struct.pack("<HHIIIIII", 1, 28, 28 + len(dove) + len(dati), ns, 0, 0, 28 + len(dove), 0) + dove + dati
    resto = ax[8 + lung:]
    segno = struct.pack("<I", 0x7777777)
    assert resto.count(segno) == 1
    resto = resto.replace(segno, struct.pack("<I", versione))
    return struct.pack("<HHI", 3, 8, 8 + len(nuovo) + len(resto)) + nuovo + resto


# ---------------------------------------------------------------- Android: firma (schema v2)
def _primo(bit):
    piccoli = [p for p in range(3, 2000, 2) if all(p % q for q in range(3, int(p ** .5) + 1, 2))]
    while True:
        n = secrets.randbits(bit) | 1 | 3 << (bit - 2)
        if any(n % p == 0 for p in piccoli) or (n - 1) % 65537 == 0:
            continue
        d, r = n - 1, 0
        while d % 2 == 0:
            d, r = d // 2, r + 1
        for _ in range(24):
            x = pow(secrets.randbelow(n - 3) + 2, d, n)
            if x in (1, n - 1):
                continue
            for _ in range(r - 1):
                x = x * x % n
                if x == n - 1:
                    break
            else:
                break
        else:
            return n


def _der(t, *p):
    b = b"".join(p)
    n = len(b)
    l = bytes([n]) if n < 128 else (lambda k: bytes([128 + len(k)]) + k)(n.to_bytes((n.bit_length() + 7) // 8, "big"))
    return bytes([t]) + l + b


def _num(n):
    return _der(2, n.to_bytes(n.bit_length() // 8 + 1, "big"))


SHA_RSA = bytes.fromhex("300d06092a864886f70d01010b0500")


def _firma(k, dati):
    d = bytes.fromhex("3031300d060960864801650304020105000420") + hashlib.sha256(dati).digest()
    n = (k["n"].bit_length() + 7) // 8
    return pow(int.from_bytes(b"\0\1" + b"\xff" * (n - len(d) - 3) + b"\0" + d, "big"), k["d"], k["n"]).to_bytes(n, "big")


def chiave(file):
    """La firma personale di Simone: creata una volta sola e tenuta sul PC, cosi' le app si possono aggiornare."""
    file = Path(file)
    try:
        k = json.loads(file.read_text("utf-8"))
        return {"n": int(k["n"], 16), "d": int(k["d"], 16), "cert": base64.b64decode(k["cert"])}
    except FileNotFoundError:
        pass
    p = _primo(1024)
    q = _primo(1024)
    while p == q:
        q = _primo(1024)
    k = {"n": p * q, "d": pow(65537, -1, math.lcm(p - 1, q - 1))}
    chi = _der(0x30, *[_der(0x31, _der(0x30, bytes.fromhex(o), _der(12, v))) for o, v in
                       (("0603550406", b"IT"), ("060355040a", b"G77 Corp"), ("0603550403", b"Simone Gamba"))])
    pub = _der(0x30, bytes.fromhex("300d06092a864886f70d0101010500"), _der(3, b"\0" + _der(0x30, _num(k["n"]), _num(65537))))
    corpo = _der(0x30, _der(0xa0, _num(2)), _num(secrets.randbits(63) | 1), SHA_RSA, chi,
                 _der(0x30, _der(23, b"260101000000Z"), _der(24, b"20560101000000Z")), chi, pub)
    k["cert"] = _der(0x30, corpo, SHA_RSA, _der(3, b"\0" + _firma(k, corpo)))
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(json.dumps({"n": "%x" % k["n"], "d": "%x" % k["d"], "cert": base64.b64encode(k["cert"]).decode()}), "utf-8")
    return k


def firma_apk(b, k):
    fine = b.rfind(b"PK\5\6")
    cd_n, cd = struct.unpack_from("<II", b, fine + 12)
    assert cd + cd_n == fine and fine + 22 == len(b)
    lp = lambda *x: (lambda y: struct.pack("<I", len(y)) + y)(b"".join(x))
    pezzi = [s[i:i + (1 << 20)] for s in (b[:cd], b[cd:fine], b[fine:]) for i in range(0, len(s), 1 << 20)]
    somma = hashlib.sha256(b"\x5a" + struct.pack("<I", len(pezzi)) + b"".join(
        hashlib.sha256(b"\xa5" + struct.pack("<I", len(p)) + p).digest() for p in pezzi)).digest()
    alg = struct.pack("<I", 0x0103)
    firmati = lp(lp(alg, lp(somma))) + lp(lp(k["cert"])) + lp()
    pub = _der(0x30, bytes.fromhex("300d06092a864886f70d0101010500"), _der(3, b"\0" + _der(0x30, _num(k["n"]), _num(65537))))
    v2 = lp(lp(lp(firmati), lp(lp(alg, lp(_firma(k, firmati)))), lp(pub)))
    coppie = struct.pack("<QI", len(v2) + 4, 0x7109871a) + v2
    manca = -(len(coppie) + 32) % 4096
    if manca:
        manca += 4096 if manca < 12 else 0
        coppie += struct.pack("<QI", manca - 8, 0x42726577) + b"\0" * (manca - 12)
    n = len(coppie) + 24
    blocco = struct.pack("<Q", n) + coppie + struct.pack("<Q", n) + b"APK Sig Block 42"
    return b[:cd] + blocco + b[cd:fine] + b[fine:fine + 16] + struct.pack("<I", cd + len(blocco)) + b[fine + 20:]


def riscrivi_zip(voci):
    """voci = [(nome, dati, compresso)]. I file non compressi sono allineati come vuole Android."""
    o = io.BytesIO()
    with zipfile.ZipFile(o, "w") as z:
        for nome, d, compresso in voci:
            i = zipfile.ZipInfo(nome, (2026, 1, 1, 0, 0, 0))
            i.compress_type = zipfile.ZIP_DEFLATED if compresso else zipfile.ZIP_STORED
            if not compresso:
                p = -(o.tell() + 30 + len(nome.encode())) % 4
                i.extra = struct.pack("<HH", 0xd935, p) + b"\0" * p if p else b""
            z.writestr(i, d)
    return o.getvalue()


def fai_apk(files, titolo, im, dest, file_chiave):
    voci = []
    with zipfile.ZipFile(GUSCI / "guscio_android.apk") as z:
        for i in z.infolist():
            d = z.read(i)
            if i.filename.startswith("META-INF/"):
                continue
            if i.filename == "AndroidManifest.xml":
                d = cambia_manifesto(d, {"it.g77.modello": "it.g77." + codice_di(titolo), "G77MODELLO": titolo}, int((time.time() - 1767225600) // 60))
            elif i.filename.endswith("ic_launcher.png"):
                d = png(im.resize((192, 192)))
            voci.append((i.filename, d, i.compress_type != 0))
    voci += [("assets/web/" + n, d, True) for n, d in files.items()]
    Path(dest).write_bytes(firma_apk(riscrivi_zip(voci), chiave(file_chiave)))
    return Path(dest)


# ---------------------------------------------------------------- prova automatica
SPIA = """<script>(function(){var E=[];function n(x){x=String(x).slice(0,400);if(E.length<8&&E.indexOf(x)<0)E.push(x)}window.__g77n=n;
addEventListener('error',function(e){if(e.target&&e.target!==window&&(e.target.src||e.target.href))n('File che non si carica: '+(e.target.src||e.target.href));else n((e.message||'errore')+' (riga '+(e.lineno||0)+')')},true);
addEventListener('unhandledrejection',function(e){n('Promessa: '+(e.reason&&e.reason.message||e.reason))});
var ce=console.error;console.error=function(){n('console: '+[].join.call(arguments,' '));ce.apply(console,arguments)};
addEventListener('submit',function(e){if(!e.defaultPrevented){e.preventDefault();n('Un modulo (form) ricarica la pagina quando si preme il tasto: serve preventDefault o lo script non e\\' partito.')}});
window.alert=function(){};window.confirm=function(){return true};window.prompt=function(a,b){return b||'prova'};window.print=function(){};window.open=function(){return null};
addEventListener('load',function(){setTimeout(function(){var vis=function(x){var r=x.getBoundingClientRect();return r.width>2&&r.height>2};
var testo=(document.body.innerText||'').trim(),fig=document.querySelectorAll('canvas,svg,img').length;if(!testo&&!fig)n('La pagina si apre vuota.');
if(document.documentElement.scrollWidth>innerWidth+8)n('La pagina e\\' piu\\' larga dello schermo ('+document.documentElement.scrollWidth+' su '+innerWidth+'): va adattata al telefono.');
var visti=new Set(),tot=0,giro=0;(function passo(){var l=[].filter.call(document.querySelectorAll('input:not([type=file]),textarea,select'),vis);
l.forEach(function(x){if(x.value===''&&!x.disabled){try{x.value=x.type==='number'||x.type==='range'?'5':x.type==='date'?'2026-05-20':x.type==='time'?'10:30':x.type==='email'?'a@b.it':x.type==='color'?'#ff0000':'prova';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){n(e.message)}}});
var b=[].filter.call(document.querySelectorAll('button,[onclick],[role=button],input[type=button],input[type=submit]'),function(x){return vis(x)&&!x.disabled&&!visti.has(x)}).slice(0,12);
b.forEach(function(x){visti.add(x);tot++;try{x.click()}catch(e){n(e.message)}});
['ArrowUp','ArrowLeft',' '].forEach(function(k){document.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:k===' '?'Space':k,bubbles:true}));document.dispatchEvent(new KeyboardEvent('keyup',{key:k,code:k===' '?'Space':k,bubbles:true}))});
if(++giro<5&&tot<50)setTimeout(passo,350);else setTimeout(fine,900)})();
function fine(){var p=document.createElement('pre');p.id='g77esito';p.textContent=btoa(unescape(encodeURIComponent(JSON.stringify({errori:E,tasti:tot}))));document.body.appendChild(p)}},500)})})();</script>"""


def trova_browser():
    v = [os.environ.get("G77_BROWSER", "")]
    for base in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        v += [str(Path(os.environ.get(base, "-")) / x) for x in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")]
    return next((x for x in v if x and Path(x).is_file()), None)


def _browser(cart, *opz):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        p = subprocess.run([trova_browser(), "--headless=new", "--no-first-run", "--disable-extensions", "--hide-scrollbars", "--mute-audio", "--no-sandbox" if not WIN else "--disable-sync",
                            "--allow-file-access-from-files", "--user-data-dir=" + t, *opz], cwd=str(cart), capture_output=True, stdin=subprocess.DEVNULL, timeout=70, **NASCOSTO)
    return p.stdout.decode("utf-8", "replace")


def prova_app(files, foto=None):
    """Apre l'app in un browser nascosto, riempie i campi, preme i tasti. Restituisce gli errori; None se non riesce a provarla."""
    if not trova_browser():
        return None
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        t = Path(t)
        for n, d in files.items():
            (t / n).parent.mkdir(parents=True, exist_ok=True)
            (t / n).write_bytes(d)
        p = files["index.html"].decode("utf-8", "replace")
        m = re.search(r"<head[^>]*>", p, re.I)
        k = m.end() if m else 0
        # la spia sta tutta su una riga: i numeri di riga degli errori restano giusti
        (t / "prova_g77.html").write_text(p[:k] + '<meta charset="utf-8">' + SPIA.replace("\n", "") + p[k:], "utf-8")
        if foto:
            try:
                _browser(t, "--window-size=1100,720", "--virtual-time-budget=4000", "--screenshot=" + str(foto), (t / "index.html").as_uri())
            except (subprocess.TimeoutExpired, OSError):
                pass
        (t / "vuota_g77.html").write_text("<html><body>pronto</body></html>", "utf-8")
        o = None
        for giro in (1, 2):  # la prima volta il browser puo' essere lento ad avviarsi
            try:
                o = _browser(t, "--window-size=500,860", "--virtual-time-budget=12000", "--dump-dom", (t / "prova_g77.html").as_uri())
                break
            except (subprocess.TimeoutExpired, OSError):
                try:
                    if "pronto" not in _browser(t, "--dump-dom", (t / "vuota_g77.html").as_uri()):
                        return None
                except (subprocess.TimeoutExpired, OSError):
                    return None  # non e' colpa dell'app: il browser non parte
        if o is None:
            return ["L'app si blocca e non risponde piu': c'e' un ciclo che non finisce mai."]
    m = re.search(r'id="g77esito">([^<]*)<', o)
    if not m:
        return ["L'app non arriva in fondo alla prova: lo script si blocca o cancella la pagina."] if o.strip() else None
    return json.loads(base64.b64decode(m[1]))["errori"]


def crea(files, dove, file_chiave):
    """files = {nome: testo}. Crea exe e apk nella cartella dove. Restituisce (titolo, exe, apk)."""
    t = titolo_di(files["index.html"])
    im, nome = icona(t), nome_pulito(t)
    f = {n: (vesti(c, t, im) if n == "index.html" else c).encode("utf-8") for n, c in files.items()}
    return t, fai_exe(f, t, im, Path(dove) / (nome + ".exe")), fai_apk(f, t, im, Path(dove) / (nome + ".apk"), file_chiave)
