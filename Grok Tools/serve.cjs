'use strict';
// Optional loopback server. No keys in the source, environment, cookies or logs.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const projects = ['Prompt X-Ray', 'Repo Packer', 'Log Detective', 'Prompt Arena'];
const assets = ['index.html','css/styles.css','js/ui.js','js/app.js','js/api.js'];
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const endpoint = 'https://api.grok.com/v1/chat/completions';

function createServer(send = fetch) {
  return http.createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort;
    const finish = (code, body = '') => {
      res.statusCode = code;
      res.end(body);
    };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'");
    if (req.headers.host !== host) return finish(403);
    if (req.url === '/api/chat') {
      if (req.method !== 'POST' || req.headers.origin !== 'http://' + host) return finish(403);
      const authorization = req.headers.authorization || '';
      if (!/^Bearer [!-~]+$/.test(authorization)) return finish(401);
      if (req.headers['content-type'] !== 'application/json') return finish(415);
      const controller = new AbortController();
      res.on('close', () => controller.abort());
      try {
        const chunks = [];
        let length = 0;
        for await (const chunk of req) {
          length += chunk.length;
          if (length > 16 * 1024 * 1024) return finish(413);
          chunks.push(chunk);
        }
        const body = Buffer.concat(chunks);
        const upstream = await send(endpoint, {
          method: 'POST', redirect: 'error', body, signal: controller.signal,
          headers: {Authorization: authorization, 'Content-Type':'application/json'}
        });
        if (!upstream.ok) {
          await upstream.body?.cancel();
          return finish(upstream.status);
        }
        res.setHeader('Content-Type',upstream.headers.get('content-type')?.includes('text/event-stream') ?
          'text/event-stream' : 'application/json');
        await pipeline(Readable.fromWeb(upstream.body), res);
      } catch {
        if (!res.headersSent && !res.destroyed) finish(502);
        else res.destroy();
      }
      return;
    }
    if (req.method !== 'GET') return finish(405);
    res.setHeader('Content-Type','text/html; charset=utf-8');
    if (req.url === '/') {
      const links = projects.map(name => '<li><a href="/Grok%20'+encodeURIComponent(name)+'/index.html">Grok '+name+'</a></li>');
      return finish(200,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Grok Tools</title><style>body{background:#0b0d11;color:white;font:18px/2 system-ui;margin:8%}a{color:#bcacff}</style><h1>Grok Tools</h1><ul>'+links.join('')+'</ul><p>Local API relay · api.grok.com</p>');
    }
    let url;
    try { url = decodeURIComponent(req.url); } catch { return finish(400); }
    for (const project of projects) {
      for (const asset of assets) {
        const relative = 'Grok ' + project + '/' + asset;
        if (url !== '/' + relative) continue;
        const file = path.join(__dirname,relative);
        if (!fs.existsSync(file)) return finish(404);
        res.setHeader('Content-Type',types[path.extname(file)]+'; charset=utf-8');
        const content = fs.readFileSync(file,'utf8');
        return finish(200,asset === 'index.html' ? content.replace('<head>','<head><meta name="grok-relay" content="local">') : content);
      }
    }
    finish(404);
  });
}
module.exports = {createServer};
if (require.main === module) {
  createServer().listen(8787,'127.0.0.1',()=>console.log('Grok Tools: http://127.0.0.1:8787/  (Ctrl+C to stop)'));
}
