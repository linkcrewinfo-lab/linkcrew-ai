#!/usr/bin/env python3

import http.server
import socketserver
import os
import json
from urllib.parse import urlparse

PORT = int(os.environ.get('PORT', 8080))

class CORSHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        if self.path == '/' or self.path == '/index.html':
            # Serve the main HTML file
            self.send_response(200)
            self.send_header('Content-type', 'text/html')
            self.end_headers()

            with open('/home/linkcrew_info/simple-frontend.html', 'rb') as f:
                self.wfile.write(f.read())
        else:
            super().do_GET()

if __name__ == "__main__":
    os.chdir('/home/linkcrew_info')

    with socketserver.TCPServer(("", PORT), CORSHTTPRequestHandler) as httpd:
        print(f"Frontend server running at port {PORT}")
        print(f"Access at: http://localhost:{PORT}")
        httpd.serve_forever()