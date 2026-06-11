#!/usr/bin/env python3
"""Local dev server with SPA fallback (matches production .htaccess behaviour)."""

import http.server
import os
import socketserver

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8000

STATIC_EXTENSIONS = {
    '.html', '.css', '.js', '.mjs', '.json', '.map',
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.ico',
    '.woff', '.woff2', '.ttf', '.mp4', '.webm', '.pdf', '.txt', '.xml',
}


class SPARequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        path = self.path.split('?', 1)[0].split('#', 1)[0]
        local = path.lstrip('/')
        local_path = os.path.join(ROOT, local) if local else ROOT

        if local and os.path.isfile(local_path):
            return super().do_GET()

        if path.rstrip('/') != '/streamsphere':
            if local and os.path.isdir(local_path):
                index = os.path.join(local_path, 'index.html')
                if os.path.isfile(index):
                    return super().do_GET()

        ext = os.path.splitext(path)[1].lower()
        if ext in STATIC_EXTENSIONS:
            return super().do_GET()

        self.path = '/index.html'

        return super().do_GET()


if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('', PORT), SPARequestHandler) as httpd:
        print(f'Claps Learn dev server: http://localhost:{PORT}')
        print('SPA routes (/about-us, /blog, etc.) fall back to index.html')
        httpd.serve_forever()
