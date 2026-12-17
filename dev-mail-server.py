#!/usr/bin/env python3
"""
Zero-dependency Local Dev SMTP Server (127.0.0.1:1025) + Webmail Inbox (0.0.0.0:8025)
for Supermarket registration verification and password recovery testing.
"""
import asyncio
import email
from email import policy
from email.header import decode_header
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import html
import json
import os
import re
import threading
from collections import deque
from datetime import datetime

SMTP_HOST = os.environ.get("SMTP_HOST", "127.0.0.1")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "1025"))
WEB_HOST = os.environ.get("WEB_HOST", "0.0.0.0")
WEB_PORT = int(os.environ.get("WEB_PORT", "8025"))

MESSAGES = deque(maxlen=100)
MSG_LOCK = threading.Lock()
NEXT_ID = 1


def decode_mime_header_value(raw: str) -> str:
    if not raw:
        return ""
    parts = []
    for chunk, charset in decode_header(raw):
        if isinstance(chunk, bytes):
            parts.append(chunk.decode(charset or "utf-8", errors="replace"))
        else:
            parts.append(chunk)
    return "".join(parts)


def parse_raw_email(sender: str, recipients: list[str], raw_bytes: bytes):
    global NEXT_ID
    msg = email.message_from_bytes(raw_bytes, policy=policy.default)
    subject = decode_mime_header_value(msg.get("Subject", "(Sin asunto)"))
    from_hdr = decode_mime_header_value(msg.get("From", sender or "no-reply@supermarket.local"))
    to_hdr = decode_mime_header_value(msg.get("To", ", ".join(recipients)))

    html_body = ""
    text_body = ""
    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            disp = str(part.get("Content-Disposition", ""))
            if "attachment" in disp.lower():
                continue
            try:
                payload = part.get_content()
            except Exception:
                raw_p = part.get_payload(decode=True) or b""
                payload = raw_p.decode(part.get_content_charset() or "utf-8", errors="replace")
            if ctype == "text/html" and not html_body:
                html_body = str(payload)
            elif ctype == "text/plain" and not text_body:
                text_body = str(payload)
    else:
        try:
            payload = msg.get_content()
        except Exception:
            raw_p = msg.get_payload(decode=True) or b""
            payload = raw_p.decode(msg.get_content_charset() or "utf-8", errors="replace")
        if msg.get_content_type() == "text/html":
            html_body = str(payload)
        else:
            text_body = str(payload)

    searchable = re.sub(r"<[^>]+>", " ", html_body or "") + " " + (text_body or "")
    otp_match = re.search(r"\b(\d{6})\b", searchable)
    otp_code = otp_match.group(1) if otp_match else None

    with MSG_LOCK:
        entry = {
            "id": NEXT_ID,
            "from": from_hdr,
            "to": to_hdr or ", ".join(recipients),
            "subject": subject,
            "otpCode": otp_code,
            "textBody": text_body,
            "htmlBody": html_body,
            "receivedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        }
        NEXT_ID += 1
        MESSAGES.appendleft(entry)


async def handle_smtp_client(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    writer.write(b"220 127.0.0.1 Supermarket Dev SMTP Ready\r\n")
    await writer.drain()

    mail_from = ""
    rcpt_to: list[str] = []

    try:
        while True:
            line_bytes = await reader.readline()
            if not line_bytes:
                break
            line = line_bytes.decode("utf-8", errors="replace").rstrip("\r\n")
            upper = line.upper()

            if upper.startswith("EHLO"):
                writer.write(b"250-127.0.0.1\r\n250-SIZE 10485760\r\n250 8BITMIME\r\n")
            elif upper.startswith("HELO"):
                writer.write(b"250 127.0.0.1\r\n")
            elif upper.startswith("MAIL FROM:"):
                mail_from = line[10:].strip().strip("<>")
                rcpt_to = []
                writer.write(b"250 2.1.0 Ok\r\n")
            elif upper.startswith("RCPT TO:"):
                rcpt_to.append(line[8:].strip().strip("<>"))
                writer.write(b"250 2.1.5 Ok\r\n")
            elif upper == "DATA":
                writer.write(b"354 End data with <CR><LF>.<CR><LF>\r\n")
                await writer.drain()
                chunks: list[bytes] = []
                while True:
                    data_line = await reader.readline()
                    if not data_line:
                        break
                    stripped = data_line.rstrip(b"\r\n")
                    if stripped == b".":
                        break
                    if stripped.startswith(b".."):
                        data_line = data_line[1:]
                    chunks.append(data_line)
                parse_raw_email(mail_from, rcpt_to, b"".join(chunks))
                writer.write(b"250 2.0.0 Ok: queued\r\n")
            elif upper == "RSET":
                mail_from = ""
                rcpt_to = []
                writer.write(b"250 2.0.0 Ok\r\n")
            elif upper == "NOOP":
                writer.write(b"250 2.0.0 Ok\r\n")
            elif upper == "QUIT":
                writer.write(b"221 2.0.0 Bye\r\n")
                await writer.drain()
                break
            else:
                writer.write(b"250 Ok\r\n")

            await writer.drain()
    except Exception:
        pass
    finally:
        writer.close()


def run_smtp_loop():
    async def runner():
        server = await asyncio.start_server(handle_smtp_client, SMTP_HOST, SMTP_PORT)
        print(f"SMTP dev server listening on {SMTP_HOST}:{SMTP_PORT}", flush=True)
        async with server:
            await server.serve_forever()

    asyncio.run(runner())


INBOX_HTML = """<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Supermarket Dev Mail Inbox</title>
  <style>
    :root { --lime: #bfecac; --lime-soft: #eefbe8; --ink: #14331b; --forest: #1f4d2a; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f7faf5; color: var(--ink); }
    header { background: var(--lime); padding: 18px 28px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid rgba(20,51,27,.12); }
    h1 { margin: 0; font-size: 1.3rem; font-weight: 800; }
    .sub { font-size: .85rem; opacity: .82; }
    .actions { display: flex; gap: 10px; align-items: center; }
    button { cursor: pointer; border: 1px solid rgba(20,51,27,.2); background: #fff; color: var(--ink); padding: 8px 14px; border-radius: 999px; font-weight: 700; }
    button:hover { background: var(--lime-soft); }
    main { max-width: 960px; margin: 28px auto; padding: 0 18px; display: grid; gap: 18px; }
    .empty { background: #fff; border-radius: 20px; padding: 48px 24px; text-align: center; border: 1px dashed rgba(20,51,27,.25); }
    .card { background: #fff; border-radius: 20px; padding: 20px; border: 1px solid rgba(20,51,27,.08); box-shadow: 0 8px 20px rgba(20,51,27,.06); }
    .card-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; border-bottom: 1px solid rgba(20,51,27,.08); padding-bottom: 12px; margin-bottom: 14px; }
    .subject { font-weight: 800; font-size: 1.05rem; }
    .meta { font-size: .85rem; color: #44604a; margin-top: 4px; }
    .otp-box { display: inline-flex; align-items: center; gap: 10px; background: var(--lime); color: var(--ink); padding: 8px 14px; border-radius: 14px; font-weight: 800; font-size: 1.1rem; letter-spacing: .12em; }
    .body-frame { background: #fbfdf9; border: 1px solid rgba(20,51,27,.06); border-radius: 14px; padding: 14px; overflow-x: auto; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Supermarket Dev Mail Inbox</h1>
      <div class="sub">SMTP activo en 127.0.0.1:1025 &middot; Actualización automática cada 3s</div>
    </div>
    <div class="actions">
      <button onclick="loadMessages()">Actualizar ahora</button>
      <button onclick="clearMessages()">Vaciar bandeja</button>
    </div>
  </header>
  <main id="inbox"></main>
  <script>
    function esc(s) {
      return String(s || '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    }
    function copyCode(code, btn) {
      navigator.clipboard.writeText(code);
      const old = btn.textContent;
      btn.textContent = 'Copiado!';
      setTimeout(() => { btn.textContent = old; }, 1200);
    }
    async function loadMessages() {
      const res = await fetch('/api/messages');
      const items = await res.json();
      const root = document.getElementById('inbox');
      if (!items.length) {
        root.innerHTML = '<div class="empty"><h3>Bandeja vacía</h3><p>Registra un usuario o solicita recuperar contraseña en <strong>http://localhost:5173</strong> para ver el código de verificación aquí.</p></div>';
        return;
      }
      root.innerHTML = items.map(m => `
        <article class="card">
          <div class="card-top">
            <div>
              <div class="subject">${esc(m.subject)}</div>
              <div class="meta"><strong>Para:</strong> ${esc(m.to)} &middot; <strong>De:</strong> ${esc(m.from)} &middot; ${esc(m.receivedAt)}</div>
            </div>
            ${m.otpCode ? `<div class="otp-box"><span>${esc(m.otpCode)}</span><button type="button" onclick="copyCode('${esc(m.otpCode)}', this)">Copiar</button></div>` : ''}
          </div>
          <div class="body-frame">${m.htmlBody || '<pre style="margin:0;white-space:pre-wrap">' + esc(m.textBody) + '</pre>'}</div>
        </article>
      `).join('');
    }
    async function clearMessages() {
      await fetch('/api/messages', { method: 'DELETE' });
      loadMessages();
    }
    loadMessages();
    setInterval(loadMessages, 3000);
  </script>
</body>
</html>
"""


class WebmailHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def do_GET(self):
        if self.path.startswith("/api/messages"):
            with MSG_LOCK:
                payload = json.dumps(list(MESSAGES), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(payload)
            return

        body = INBOX_HTML.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(body)

    def do_DELETE(self):
        if self.path.startswith("/api/messages"):
            with MSG_LOCK:
                MESSAGES.clear()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(b'{"cleared":true}')
            return
        self.send_response(404)
        self.end_headers()


if __name__ == "__main__":
    smtp_thread = threading.Thread(target=run_smtp_loop, daemon=True)
    smtp_thread.start()
    httpd = ThreadingHTTPServer((WEB_HOST, WEB_PORT), WebmailHandler)
    print(f"Webmail UI listening on http://{WEB_HOST}:{WEB_PORT}", flush=True)
    httpd.serve_forever()
