#!/usr/bin/env python3
"""Local dev server with SPA fallback (matches production .htaccess behaviour)."""

import http.server
import argparse
import os
import socketserver

ROOT = os.path.dirname(os.path.abspath(__file__))
HOST = '127.0.0.1'
PORT = 8000

STATIC_EXTENSIONS = {
    '.html', '.css', '.js', '.mjs', '.json', '.map',
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.ico',
    '.woff', '.woff2', '.ttf', '.mp4', '.webm', '.pdf', '.txt', '.xml',
}


class SPARequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def _apply_spa_fallback(self):
        path = self.path.split('?', 1)[0].split('#', 1)[0]
        local = path.lstrip('/')
        local_path = os.path.join(ROOT, local) if local else ROOT

        if local and os.path.isfile(local_path):
            return

        if path.rstrip('/') != '/streamsphere':
            if local and os.path.isdir(local_path):
                index = os.path.join(local_path, 'index.html')
                if os.path.isfile(index):
                    return

        ext = os.path.splitext(path)[1].lower()
        if ext in STATIC_EXTENSIONS:
            return

        self.path = '/index.html'

    def do_GET(self):
        self._apply_spa_fallback()
        return super().do_GET()

    def do_HEAD(self):
        self._apply_spa_fallback()
        return super().do_HEAD()


class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Run the Claps Learn local dev server.')
    parser.add_argument('--host', default=HOST)
    parser.add_argument('--port', type=int, default=PORT)
    args = parser.parse_args()

    with ThreadingTCPServer((args.host, args.port), SPARequestHandler) as httpd:
        print(f'Claps Learn dev server: http://{args.host}:{args.port}')
        print('SPA routes (/about-us, /blog, etc.) fall back to index.html')
        httpd.serve_forever()
