"""Web Simulation and Game Launcher for The Museum's Vanishing Family Trees.

Starts a local web server and automatically opens the interactive game/simulation in your browser.
"""

import http.server
import socket
import socketserver
import threading
import webbrowser
import os
import sys

PORT = 8080

def find_free_port(start_port=8080):
    port = start_port
    while port < 8180:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(('127.0.0.1', port)) != 0:
                return port
            port += 1
    return start_port

def main():
    port = find_free_port(PORT)
    web_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(web_dir)

    handler = http.server.SimpleHTTPRequestHandler
    
    print("=" * 76)
    print("  LAUNCHING MUSEUM TREE ARCHIVAL WEB SIMULATION & PUZZLE GAME")
    print("=" * 76)
    print(f"Serving directory: {web_dir}")
    print(f"Local URL        : http://localhost:{port}/museum_tree_simulation.html")
    print("=" * 76)
    print("Press Ctrl+C at any time in this terminal to stop the server.\n")

    url = f"http://localhost:{port}/museum_tree_simulation.html"

    # Open browser after a short delay
    threading.Timer(0.8, lambda: webbrowser.open(url)).start()

    with socketserver.TCPServer(("127.0.0.1", port), handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down museum web simulation server. Goodbye!")
            sys.exit(0)

if __name__ == "__main__":
    main()
