from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
import sys
import webbrowser

folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs")
handler = partial(SimpleHTTPRequestHandler, directory=folder)

server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
port = server.server_address[1]
url = "http://127.0.0.1:" + str(port) + "/"

print("Open " + url + "  |  Ctrl+C to stop")
sys.stdout.flush()

open_browser = True
for arg in sys.argv:
    if arg == "--no-browser":
        open_browser = False

if open_browser:
    webbrowser.open(url)

try:
    server.serve_forever()
except KeyboardInterrupt:
    print("Stopped")