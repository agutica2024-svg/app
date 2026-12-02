# Descarga productos de la tienda Moovic (Shopify) y genera productos.json para la app.
import json, urllib.request, datetime
T = 'https://moovicaccesorios.com'
def bajar(col, n=16):
    req = urllib.request.Request(f'{T}/collections/{col}/products.json?limit={n}', headers={'User-Agent': 'MoovicApp/1.0'})
    data = json.load(urllib.request.urlopen(req, timeout=30))
    out = []
    for p in data.get('products', []):
        vs = [v for v in p.get('variants', []) if v.get('available', True)] or p.get('variants', [])
        if not vs: continue
        v = vs[0]
        img = (p.get('images') or [{}])[0].get('src', '')
        if img: img += ('&' if '?' in img else '?') + 'width=400'
        out.append({'titulo': p['title'], 'handle': p['handle'], 'precio': v.get('price'),
                    'antes': v.get('compare_at_price'), 'img': img, 'variante': v.get('id')})
    return out
res = {'actualizado': datetime.datetime.utcnow().isoformat() + 'Z',
       'novedades': bajar('novedades'), 'top': bajar('los-mas-valorados')}
json.dump(res, open('productos.json', 'w'), ensure_ascii=False)
print('novedades', len(res['novedades']), 'top', len(res['top']))
