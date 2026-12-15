"""Local preview server for DNPals: python serve.py  ->  http://localhost:5173
Same as `python -m http.server`, but tells the browser not to cache, so edits show up on refresh."""
import http.server
import socketserver

PORT = 5173


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", PORT), NoCacheHandler) as httpd:
    print(f"DNPals running at http://localhost:{PORT}  (Ctrl+C to stop)")
    httpd.serve_forever()
