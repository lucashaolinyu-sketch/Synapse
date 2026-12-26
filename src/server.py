"""Loopback-only static app. Model service disabled unless explicitly configured."""
import os, json, mimetypes, threading, webbrowser
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlsplit
HOST='127.0.0.1:8765'
ROOT=Path(__file__).resolve().parent.parent/'docs'
FILES={'index.html','icon-192.png','icon-512.png','app.webmanifest','sw.js'}
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
def ask(prompt):
    url=os.getenv('SYNAPSE_ENDPOINT','')
    model=os.getenv('SYNAPSE_MODEL','')
    key=os.getenv('SYNAPSE_KEY','')
    if not url or not model: raise ValueError('未配置模型，请使用复制提示词功能')
    parts=urlsplit(url)
    if parts.scheme!='https' and not (parts.scheme=='http' and parts.hostname in ('127.0.0.1','localhost','::1')):raise ValueError('只允许 HTTPS 或本机模型')
    headers={'Content-Type':'application/json'}
    if key:headers['Authorization']='Bearer '+key
    try:
        body=json.loads(prompt)
    except json.JSONDecodeError:
        body=None
    messages=body.get("messages") if isinstance(body,dict) else [dict(role="user",content=prompt)]
    if not isinstance(messages,list) or not messages or len(messages)>41 or len(messages)%2==0:
        raise ValueError("invalid conversation")
    for i,m in enumerate(messages):
        if not isinstance(m,dict) or set(m)!={"role","content"} or m["role"]!=("assistant" if i%2 else "user") or not isinstance(m["content"],str):
            raise ValueError("invalid message")
    req=Request(url,data=json.dumps(dict(model=model,messages=messages)).encode(),headers=headers)
    with build_opener(NoRedirect).open(req,timeout=90) as r:
        return json.loads(r.read(3000000))['choices'][0]['message']['content']
class App(BaseHTTPRequestHandler):
    def respond(self,status,data,mime='text/plain;charset=utf-8'):
        if isinstance(data,str):data=data.encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers();self.wfile.write(data)
    def do_GET(self):
        name='index.html' if self.path=='/' else self.path[1:]
        if self.headers.get('Host')!=HOST or name not in FILES:return self.respond(404,'Not found')
        mime={'sw.js':'text/javascript','app.webmanifest':'application/manifest+json'}.get(name,mimetypes.guess_type(name)[0])
        self.respond(200,(ROOT/name).read_bytes(),mime)
    def do_POST(self):
        if self.headers.get('Host')!=HOST or self.headers.get('Origin')!='http://'+HOST or self.path!='/ask' or self.headers.get('Content-Type')!='text/plain':return self.respond(403,'拒绝跨站请求')
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=200000:return self.respond(413,'提示词过长或为空')
            answer=ask(self.rfile.read(n).decode())
            if not isinstance(answer,str):raise TypeError()
            self.respond(200,answer)
        except ValueError:self.respond(400,'未配置模型、超过 21 轮或返回格式错误。请检查配置，或使用复制提示词。')
        except Exception:self.respond(502,'模型请求失败，请检查服务、模型名称和权限。')
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',8765),App) as server:
        print('Synapse  http://'+HOST+'  |  Ctrl+C stops the server')
        threading.Timer(.6,webbrowser.open,args=('http://'+HOST+'/',)).start()
        server.serve_forever()
