"""Authorize the site owner's Spotify account and install the Worker secret."""

import base64
import getpass
import json
import secrets
import subprocess
import sys
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen

REDIRECT = "http://127.0.0.1:8888/callback"
SCOPES = "user-read-currently-playing user-read-recently-played"


def authorize():
    client_id = input("Spotify client ID: ").strip()
    secret = getpass.getpass("Spotify client secret (hidden): ").strip()
    if not client_id or not secret:
        sys.exit("Both Spotify credentials are required.")
    state = secrets.token_urlsafe(32)
    result = {}

    class Callback(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # The request URL contains the temporary authorization code.

        def do_GET(self):
            url = urlsplit(self.path)
            params = parse_qs(url.query)
            if url.path != "/callback" or params.get("state") != [state]:
                self.send_error(400)
                return
            result.update(params)
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(b"Spotify responded. Return to your terminal to finish.")

    query = urlencode(dict(client_id=client_id, response_type="code", scope=SCOPES,
                           redirect_uri=REDIRECT, state=state, show_dialog="true"))
    link = "https://accounts.spotify.com/authorize?" + query
    with HTTPServer(("127.0.0.1", 8888), Callback) as server:
        server.timeout = 1
        print("Approve access in your browser. If it did not open, visit:\n" + link)
        webbrowser.open(link)
        deadline = time.monotonic() + 300
        while not result and time.monotonic() < deadline:
            server.handle_request()
    if not result.get("code"):
        sys.exit("Authorization was denied or timed out. Run this command again to retry.")
    basic = base64.b64encode(f"{client_id}:{secret}".encode()).decode()
    request = Request("https://accounts.spotify.com/api/token", headers={
        "Authorization": "Basic " + basic,
        "Content-Type": "application/x-www-form-urlencoded",
    }, data=urlencode(dict(grant_type="authorization_code", code=result["code"][0],
                           redirect_uri=REDIRECT)).encode())
    try:
        with urlopen(request, timeout=30) as response:
            tokens = json.load(response)
    except HTTPError as error:
        sys.exit(f"Spotify token exchange failed (HTTP {error.code}). Check the app credentials.")
    if not tokens.get("refresh_token") or not set(SCOPES.split()) <= set(tokens.get("scope", "").split()):
        sys.exit("Spotify did not grant the required playback access.")
    subprocess.run(["npx", "wrangler", "secret", "put", "SPOTIFY_REFRESH_TOKEN"],
                   input=tokens["refresh_token"], text=True, check=True,
                   cwd=Path(__file__).resolve().parent)
    print("Spotify authorized. The refresh token is stored in the nils-listening Worker.")


if __name__ == "__main__":
    authorize()
