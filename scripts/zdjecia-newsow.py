# Pobiera zdjęcia do newsów, które automat zaznaczył polem „zdjecieDoPobrania”
# (zdjęcia na wolnej licencji z Wikimedia Commons albo z biur prasowych, które na to pozwalają).
# Robi dwie wersje JPG: 1600 px (strona wpisu) i 800 px (kafelki), wpisuje pole „zdjecie” i usuwa „zdjecieDoPobrania”.
# Uruchamia go GitHub (.github/workflows/zdjecia-newsow.yml) – nasz kontener nie ma dostępu do tych serwerów.
import io, json, pathlib, sys, time, urllib.error, urllib.request
from PIL import Image

KATALOG = pathlib.Path("data/aktualnosci")
WYJSCIE = pathlib.Path("public/aktualnosci")
WYJSCIE.mkdir(parents=True, exist_ok=True)
# skąd wolno pobierać (inne adresy pomijamy – bezpieczeństwo)
DOZWOLONE = ("https://upload.wikimedia.org/", "https://commons.wikimedia.org/")
zmienione = 0

for plik in sorted(KATALOG.glob("*.json")):
    if plik.name.startswith("_"):
        continue
    wpis = json.loads(plik.read_text(encoding="utf-8"))
    z = wpis.get("zdjecieDoPobrania")
    if not z or wpis.get("zdjecie"):
        continue
    url = z.get("url", "")
    if not url.startswith(DOZWOLONE):
        print(f"{plik.name}: adres spoza listy dozwolonych – pomijam ({url})")
        continue
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "MotoRaportBot/1.0 (https://moto-raport.pl)"})
        # Wikimedia ogranicza liczbę pobrań na minutę (błąd 429) – czekamy i próbujemy ponownie
        for proba in range(5):
            try:
                dane = urllib.request.urlopen(req, timeout=60).read()
                break
            except urllib.error.HTTPError as e:
                if e.code != 429 or proba == 4:
                    raise
                time.sleep(min(int(e.headers.get("Retry-After") or 20), 60) + 2)
        time.sleep(3)
        obraz = Image.open(io.BytesIO(dane)).convert("RGB")
    except Exception as e:
        print(f"{plik.name}: nie udało się pobrać zdjęcia: {e}")
        continue
    # kadr 16:9 ze środka – tak wyglądają kafelki
    w, h = obraz.size
    cel = 16 / 9
    if w / h > cel:
        nowa = int(h * cel); obraz = obraz.crop(((w - nowa) // 2, 0, (w - nowa) // 2 + nowa, h))
    else:
        nowa = int(w / cel); obraz = obraz.crop((0, (h - nowa) // 2, w, (h - nowa) // 2 + nowa))
    slug = wpis["slug"]
    wersje = {}
    for nazwa, szer in (("duze", 1600), ("male", 800)):
        kopia = obraz.copy()
        if kopia.width > szer:
            kopia = kopia.resize((szer, round(szer * kopia.height / kopia.width)), Image.LANCZOS)
        sciezka = WYJSCIE / (f"{slug}.jpg" if nazwa == "duze" else f"{slug}-800.jpg")
        kopia.save(sciezka, "JPEG", quality=80, optimize=True, progressive=True)
        wersje[nazwa] = (f"/aktualnosci/{sciezka.name}", kopia.size)
    wpis["zdjecie"] = {
        "duze": wersje["duze"][0],
        "male": wersje["male"][0],
        "szerokosc": wersje["duze"][1][0],
        "wysokosc": wersje["duze"][1][1],
        "alt": z.get("alt", wpis.get("tytul", "")),
        "podpis": z.get("podpis", ""),
        "zrodlo": z.get("zrodlo", url),
    }
    del wpis["zdjecieDoPobrania"]
    plik.write_text(json.dumps(wpis, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    zmienione += 1
    print(f"{plik.name}: zdjęcie zapisane ({wersje['duze'][1][0]}×{wersje['duze'][1][1]})")

print(f"Gotowe, nowych zdjęć: {zmienione}")
