"""Builds seed/raw/extra.json: FNP + IGP hero banners and "Trending Gifts" products.

Product lists were captured from the FNP jewellery page and IGP jewellery page.
This script probes the image CDNs to find each product's gallery images.
Run: python -I scripts/build_extra.py
"""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "Mozilla/5.0"}

FNP_IMG = "https://static-assets-prod.fnp.com/images/pr"
IGP_IMG = "https://cdnnew.igp.com/f_auto,q_auto,t_pnopt12prodlp/products"
IGP_BANNER = "https://cdnnew.igp.com/f_auto,q_auto:eco,t_pnopt34prodlp/banners"
FNP_BANNER = "https://static-assets-prod.fnp.com/media/images"

# slug | title | price | mrp | image version path (FNP listing "m" image)
FNP = """special-love-hamper-for-karwa-chauth|Special Love Hamper|1799|1999|v20261012161725
personalised-jewelry-box-with-pretty-pairings-set-of-12-designer-earrings|Personalised Jewelry Box with Pretty Pairings Set Of 12 Designer Earrings|1180|1380|v20260821164249
love-forever-dainty-necklace|Love Forever Dainty Necklace|449|649|v20250320222239
nuyug-solitaire-drop-pendant-set-with-attached-chain|Solitaire Drop Pendant Set with Attached Chain|1849||v20260427132936
personalised-jewellery-box-with-led-mirror|Personalised Jewellery Box With LED Mirror|1199|1499|v20261130161346
golden-couple-initial-necklace|Golden Couple Initial Necklace|1000|1100|v20250830001417
nuyug-personalised-wing-bracelet-jewellery-hamper-for-mom|Personalised Wing Bracelet Jewellery Hamper for Mom|1999||v20260422145235
nuyug-crown-pendant-anniversary-hamper|Crown Pendant Anniversary Hamper|1999|2499|v20260821164249
personalised-names-brass-necklace|Personalised Name Brass Necklace|999|1249|v300
nuyug-wing-bracelet-birthday-hamper|Wing Bracelet Birthday Hamper|1899|2399|v20260821164249
nuyug-american-diamond-danglers-jewellery-hamper-for-mom|American Diamond Danglers Jewellery Hamper for Mom|2099||v20260423111402
nuyug-amethyst-bracelet-n-photo-gift-for-mom|Amethyst Bracelet & Photo Gift for Mom|1899||v20260422145248
personalised-name-jewellery-organiser|Personalised Name Jewellery Organiser|799|1299|v20260515155732
hanuman-chalisa-classic-bracelet-l|Hanuman Chalisa Classic Bracelet|999|1149|v20260821164249
personalised-iconic-touch-silver-bracelet|Personalised Iconic Touch Silver Bracelet|1399|1449|v300
charming-pendant-n-flower-hamper-surprise|Beautiful Pendant n Bloom Hamper for Her|2199|2499|v20260908181410
charms-n-pampering-gift-by-uc-x-fnp|Charms & Pampering Gift Box|1999||v20261105175308
the-birthday-moment|The Birthday Moment|3399|3649|v20261102114350
ik-onkar-mool-mantra-shakti-kada-l|Ik Onkar Mool Mantra Shakti Kada|1899|1999|v20260821164249"""

# slug | title | price | mrp | personalisable
IGP = """p-personalized-gold-tiny-letter-necklace-for-women-401426|Personalized Gold Tiny Letter Necklace For Women|849|1550|1
p-personalized-gold-letters-bracelet-for-women-401394|Personalized Gold Letters Bracelet For Women|849|1550|1
p-personalized-gold-stud-earrings-for-women-401393|Personalized Gold Stud Earrings For Women|949|1750|1
p-personalized-gold-double-letter-pendant-necklace-for-women-401425|Personalized Gold Double Letter Pendant Necklace For Women|849|1550|1
p-personalized-gold-quote-pendant-necklace-for-women-401424|Personalized Gold Quote Pendant Necklace For Women|849|1550|1
p-personalized-gold-heart-engraved-bracelet-for-women-401395|Personalized Gold Heart Engraved Bracelet For Women|849|1550|1
p-gold-interlocking-double-heart-bracelet-for-women-401423|Gold Interlocking Double Heart Bracelet For Women|849|1550|0
p-personalized-gold-name-bracelet-for-men-401388|Personalized Gold Name Bracelet For Men|849|1550|1
p-personalized-gold-initials-and-heart-necklace-for-women-401389|Personalized Gold Initials And Heart Necklace For Women|849|1550|1
p-personalized-gold-letter-dangle-earrings-for-women-401392|Personalized Gold Letter Dangle Earrings For Women|949|1750|1
p-personalized-gold-dainty-pendant-necklace-for-women-401233|Personalized Gold Dainty Pendant Necklace For Women|849|1550|1
p-personalized-gold-curb-chain-bracelet-for-women-401227|Personalized Gold Curb Chain Bracelet For Women|849|1550|1
p-personalized-gold-two-initials-necklace-for-women-401390|Personalized Gold Two Initials Necklace For Women|849|1550|1
p-personalized-gold-handmade-bracelet-for-women-401226|Personalized Gold Handmade Bracelet For Women|849|1550|1
p-personalized-gold-name-necklace-for-women-401234|Personalized Gold Name Necklace For Women|849|1550|1
p-personalized-gold-initial-pendant-necklace-for-women-401428|Personalized Gold Initial Pendant Necklace For Women|849|1550|1
p-loving-moments-personalized-hamper-268460|Loving Moments Personalized Hamper|745|945|1
p-forever-close-personalized-photo-locket-necklace-435536|Personalized Photo Locket Necklace|475|675|1
p-women-s-day-golden-butterfly-necklace-floral-mug-gift-combo-445147|Golden Butterfly Necklace & Floral Mug Gift Combo|995||0
p-personalized-floral-heart-jewellery-organizer-for-valentine-s-day-438991|Personalized Floral Heart Jewellery Organizer|563||1
p-cherished-moments-personalized-valentine-s-day-gift-for-her-441211|Cherished Moments Personalized Gift For Her|825|956|1
p-birthday-bling-personalized-hamper-402005|Birthday Bling Personalized Hamper|925|1045|1
p-elegant-freshwater-pearl-earrings-206305|Elegant Freshwater Pearl Earrings|499||0
p-charming-jewellery-valentine-s-day-hamper-397240|Cherry Pendant, Roses & Candles Romantic Hamper|775|1075|0
p-personalized-silver-valentine-envelope-pendant-396034|Personalized Silver Love Envelope Pendant|655||1
p-personalized-pu-leather-jewellery-organizer-398238|Personalized PU Leather Jewellery Organizer|655|745|1
p-blooms-and-chocolates-valentine-s-day-gift-hamper-438412|Sweetheart Cherry Pendant & Chocolate Hamper|1045|1231|0
p-together-forever-personalized-valentine-s-day-gift-hamper-438253|Pendant, Photo Frame, And Chocolate Hamper|1145|1295|1"""

BANNERS = [
    # image, link, alt
    (f"{FNP_BANNER}/c402cb58.jpg", "/collections/anniversary-hampers", "Anniversary gifts"),
    (f"{FNP_BANNER}/eb5e29ee.jpg", "/collections/birthday-hampers", "Birthday gifts"),
    (f"{IGP_BANNER}/christmas_gifts_d_banners_5_1796309217203", "/collections/trending-gifts", "Christmas gifts"),
    (f"{FNP_BANNER}/5d7b0744.jpg", "/collections/trending-gifts", "Gifts with flowers"),
]


def exists(url):
    try:
        req = urllib.request.Request(url, headers=UA, method="GET")
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status == 200 and int(r.headers.get("Content-Length") or 1000) > 500
    except Exception:
        return False


def fnp_images(slug, ver):
    found = [f"{FNP_IMG}/l/{ver}/{slug}_{n}.jpg" for n in range(1, 7)]
    with ThreadPoolExecutor(6) as ex:
        ok = list(ex.map(exists, found))
    imgs = [u for u, k in zip(found, ok) if k]
    return imgs or [f"{FNP_IMG}/m/{ver}/{slug}.jpg"]


def igp_images(slug):
    found = [f"{IGP_IMG}/{slug}-m.jpg"] + [f"{IGP_IMG}/{slug}-{n}.jpg" for n in range(1, 7)]
    with ThreadPoolExecutor(7) as ex:
        ok = list(ex.map(exists, found))
    return [u for u, k in zip(found, ok) if k] or found[:1]


products = []
for line in FNP.splitlines():
    slug, title, price, mrp, ver = line.split("|")
    products.append({"src": "fnp", "slug": slug.replace("nuyug-", "").replace("-by-uc-x-fnp", ""), "title": title,
                     "price": int(price), "mrp": int(mrp) if mrp else None, "images": fnp_images(slug, ver),
                     "personal": "personalised" in slug})
    print("fnp", slug, len(products[-1]["images"]), file=sys.stderr)
for line in IGP.splitlines():
    slug, title, price, mrp, pers = line.split("|")
    clean = slug[2:].rsplit("-", 1)[0]
    products.append({"src": "igp", "slug": clean, "title": title, "price": int(price), "mrp": int(mrp) if mrp else None,
                     "images": igp_images(slug), "personal": pers == "1"})
    print("igp", clean, len(products[-1]["images"]), file=sys.stderr)

banners = [{"image": i, "link": l, "alt": a, "ok": exists(i)} for i, l, a in BANNERS]
out = {"banners": banners, "products": products}
with open(os.path.join(ROOT, "seed", "raw", "extra.json"), "w", encoding="utf8") as f:
    json.dump(out, f, ensure_ascii=False, indent=1)
print(f"{len(products)} products, banners ok: {[b['ok'] for b in banners]}")
