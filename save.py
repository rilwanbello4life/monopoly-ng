# serve the game AND keep scores.json + pool.json: python3 save.py 8123
import http.server, os, sys, json, time
from urllib.parse import unquote

def arg(path, key):
    if key + '=' in path:
        return unquote(path.split(key + '=', 1)[1].split('&')[0])
    return ''

class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(n)
        p = self.path.split('?')[0].rstrip('/')
        if p == '/scores.json':
            open('scores.json', 'wb').write(body)
            self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
            return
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
            self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
            return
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
