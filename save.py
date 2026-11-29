# serve the game AND keep scores.json + pool.json: python3 save.py 8123
# admin endpoints (used by admin.html): content.json / images.json writes,
# raw file upload to audio|images, and delete that also unlinks the file.
import http.server, os, sys, json, time, re
from urllib.parse import unquote

def arg(path, key):
    if key + '=' in path:
        return unquote(path.split(key + '=', 1)[1].split('&')[0])
    return ''

SAFE = re.compile(r'^[\w][\w.()-]*$')  # basename only: no slashes, no '..', no dotfiles

def safe_name(name):
    name = os.path.basename(unquote(name or ''))
    return name if SAFE.match(name) and '..' not in name else ''

def write_json(path, body):
    try:
        json.loads(body)  # refuse to store garbage
    except Exception:
        return False
    open(path, 'wb').write(body)
    return True

def drop_ref(dir_, fname):
    """remove fname from audio/manifest.json and images.json after a delete"""
    try:
        m = json.load(open('audio/manifest.json'))
        hit = False
        for label, files in m.items():
            if fname in files:
                files.remove(fname); hit = True
        if hit:
            open('audio/manifest.json', 'w').write(json.dumps(m, indent=2))
    except Exception:
        pass
    try:
        im = json.load(open('images.json'))
        hit = [k for k, v in im.items() if v == fname]
        for k in hit:
            del im[k]
        if hit:
            open('images.json', 'w').write(json.dumps(im, indent=2))
    except Exception:
        pass

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # never serve stale game code — the JS is plain files that change often
        self.send_header('Cache-Control', 'no-store')
        http.server.SimpleHTTPRequestHandler.end_headers(self)

    def ok(self, msg=b'ok'):
        self.send_response(200); self.end_headers(); self.wfile.write(msg)

    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(n)
        p = self.path.split('?')[0].rstrip('/')
        if p == '/scores.json':
            open('scores.json', 'wb').write(body)
            self.ok(); return
        if p == '/pool':
            now = time.time()
            try:
                data = json.load(open('pool.json'))
            except Exception:
                data = []
            data = [d for d in data if now - d.get('ts', 0) < 300]
            data.append({'name': arg(self.path, 'name'), 'token': arg(self.path, 'token'),
                         'city': arg(self.path, 'city'), 'ts': now})
            open('pool.json', 'w').write(json.dumps(data))
            self.ok(); return
        # ---- admin: content + assets ----
        if p == '/content.json':
            if write_json('content.json', body): self.ok()
            else: self.send_response(400); self.end_headers()
            return
        if p == '/images.json':
            if write_json('images.json', body): self.ok()
            else: self.send_response(400); self.end_headers()
            return
        if p == '/audio/manifest.json':
            if write_json('audio/manifest.json', body): self.ok()
            else: self.send_response(400); self.end_headers()
            return
        if p == '/file':  # raw upload: POST /file?dir=audio&name=banter.mp3, body = bytes
            dir_ = arg(self.path, 'dir')
            name = safe_name(arg(self.path, 'name'))
            if dir_ not in ('audio', 'images') or not name or len(body) > 40 * 1024 * 1024:
                self.send_response(400); self.end_headers(); return
            os.makedirs(dir_, exist_ok=True)
            open(os.path.join(dir_, name), 'wb').write(body)
            self.ok(); return
        if p == '/api/delete':  # POST /api/delete?dir=audio&name=x.mp3 — unlink + unreference
            dir_ = arg(self.path, 'dir')
            name = safe_name(arg(self.path, 'name'))
            if dir_ not in ('audio', 'images') or not name:
                self.send_response(400); self.end_headers(); return
            path = os.path.join(dir_, name)
            try:
                os.remove(path)
            except FileNotFoundError:
                pass
            drop_ref(dir_, name)
            self.ok(); return
        self.send_response(404); self.end_headers()

    def do_GET(self):
        p = self.path.split('?')[0].rstrip('/')
        if p == '/pool':
            now = time.time()
            city = arg(self.path, 'city')
            try:
                data = json.load(open('pool.json'))
            except Exception:
                data = []
            data = [d for d in data if now - d.get('ts', 0) < 300 and (not city or d.get('city') == city)]
            body = json.dumps(data).encode()
            self.send_response(200); self.end_headers(); self.wfile.write(body)
            return
        if p == '/scores.json' and not os.path.exists('scores.json'):
            self.send_response(404); self.end_headers(); return
        http.server.SimpleHTTPRequestHandler.do_GET(self)

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
http.server.test(HandlerClass=Handler, port=port)
