from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os, ssl, subprocess

root = Path(__file__).parent

class GitFixture(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def git(self):
        path = urlsplit(self.path)
        if not path.path.startswith('/sandbox.git/'):
            self.send_error(404)
            return
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        result = subprocess.run(['git', 'http-backend'], input=body, capture_output=True, env={
            **os.environ, 'GIT_PROJECT_ROOT': str(root), 'GIT_HTTP_EXPORT_ALL': '1',
            'PATH_INFO': path.path, 'QUERY_STRING': path.query, 'REQUEST_METHOD': self.command,
            'CONTENT_LENGTH': str(len(body)), 'CONTENT_TYPE': self.headers.get('Content-Type', ''),
        })
        headers, _, payload = result.stdout.partition(b'\r\n\r\n')
        fields = dict(line.decode().split(': ', 1) for line in headers.split(b'\r\n') if b': ' in line)
        self.send_response(int(fields.pop('Status', '200').split()[0]))
        for name, value in fields.items():
            self.send_header(name, value)
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
    do_GET = git
    do_POST = git

server = ThreadingHTTPServer(('127.0.0.1', 9448), GitFixture)
context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
context.load_cert_chain(root / 'cert.pem', root / 'key.pem')
server.socket = context.wrap_socket(server.socket, server_side=True)
server.serve_forever()
