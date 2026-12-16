"""Serve the built arcade offline. No packages or internet required."""
import argparse, functools, http.server, os, pathlib, shutil, subprocess, sys
BASE = pathlib.Path(__file__).resolve().parents[1] / "docs"
class Handler(http.server.SimpleHTTPRequestHandler):
    def list_directory(self, path):
        self.send_error(404)
    def log_message(self, *args):
        pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

def browser():
    for name in ("msedge", "google-chrome", "chromium", "chrome", "chromium-browser"):
        if shutil.which(name):
            return shutil.which(name)
    for folder in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        if folder not in os.environ:
            continue
        for name in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
            exe=pathlib.Path(os.environ[folder])/name
            if exe.is_file():
                return str(exe)
    sys.exit("Use --browser with the path to Chrome, Chromium or Edge.")

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--kiosk", action="store_true", help="Open a full-screen game window")
    parser.add_argument("--browser", help="Chrome/Edge executable for --kiosk")
    args=parser.parse_args()
    if not (BASE/"index.html").is_file():
        sys.exit("Missing docs/index.html. Extract the entire archive first.")
    with http.server.ThreadingHTTPServer(("127.0.0.1",args.port),functools.partial(Handler,directory=str(BASE))) as server:
        url="http://127.0.0.1:%d/"%server.server_port
        print(url, "  Ctrl+C to stop", flush=True)
        if args.kiosk:
            profile=pathlib.Path.home()/".astra-arcade"/"kiosk"
            subprocess.Popen([args.browser or browser(), "--user-data-dir="+str(profile), "--no-first-run", "--kiosk", url])
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
