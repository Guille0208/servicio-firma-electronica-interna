#!/usr/bin/env python3
"""Pasarela HTTP local y autenticada para el servidor C firmad.

No almacena archivos, no identifica personas y no genera firmas criptográficas.
La firma/verificación sucede exclusivamente en el servidor C con OpenSSL.
"""
import base64
import binascii
import hmac
import json
import os
import socket
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

# El firmad de esta entrega acepta líneas JSON de hasta 15 MiB.
MAX_FILE = 10 * 1024 * 1024
MAX_BODY = 15 * 1024 * 1024
MAX_RESPONSE = 64 * 1024


@dataclass(frozen=True)
class Config:
    http_host: str
    http_port: int
    tcp_host: str
    tcp_port: int
    g10_token: str
    g10_edge_key: str


def leer_configuracion():
    token = os.getenv("P6_G10_TOKEN", "")
    credentials_dir = os.getenv("CREDENTIALS_DIRECTORY")
    if credentials_dir:
        edge_key = (Path(credentials_dir) / "g10-edge").read_text(encoding="utf-8").strip()
    else:
        edge_key = os.getenv("P6_G10_EDGE_KEY", "")
    if any(len(value) < 32 or not value.isascii() or value.startswith("CAMBIAR_")
           for value in (token, edge_key)) or hmac.compare_digest(token, edge_key):
        raise ValueError("Configure una pareja G10 de credenciales distintas, de 32+ caracteres ASCII")
    host = os.getenv("P6_HTTP_HOST", "127.0.0.1")
    tcp_host = os.getenv("P6_TCP_HOST", "127.0.0.1")
    if host != "127.0.0.1" or tcp_host != "127.0.0.1":
        raise ValueError("La API y el firmante P6 deben usar la interfaz local IPv4")
    return Config(
        http_host=host,
        http_port=int(os.getenv("P6_HTTP_PORT", "8056")),
        tcp_host=tcp_host,
        tcp_port=int(os.getenv("P6_TCP_PORT", "5050")),
        g10_token=token,
        g10_edge_key=edge_key,
    )


def validar_base64(texto, max_bytes=None):
    if not isinstance(texto, str) or len(texto) % 4:
        raise ValueError("Campo Base64 inválido")
    if len(texto) > MAX_BODY:
        raise ValueError("Campo Base64 demasiado grande")
    try:
        datos = base64.b64decode(texto, validate=True)
    except (binascii.Error, ValueError) as e:
        raise ValueError("Campo Base64 inválido") from e
    if base64.b64encode(datos).decode("ascii") != texto:
        raise ValueError("Base64 no canónico")
    if max_bytes is not None and len(datos) > max_bytes:
        raise OverflowError("Archivo demasiado grande para el prototipo actual")
    return datos


def consultar_firmad(config, solicitud):
    linea = (json.dumps(solicitud, separators=(",", ":")) + "\n").encode("utf-8")
    if len(linea) > MAX_BODY:
        raise OverflowError("Solicitud demasiado grande para firmad")
    with socket.create_connection((config.tcp_host, config.tcp_port), timeout=5) as conexion:
        conexion.settimeout(10)
        conexion.sendall(linea)
        with conexion.makefile("rb") as salida:
            respuesta = salida.readline(MAX_RESPONSE + 1)
    if not respuesta.endswith(b"\n") or len(respuesta) > MAX_RESPONSE:
        raise RuntimeError("Respuesta incompleta de firmad")
    objeto = json.loads(respuesta)
    if not isinstance(objeto, dict) or objeto.get("status") not in ("OK", "ERROR"):
        raise RuntimeError("Respuesta inesperada de firmad")
    return objeto


class P6Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, config):
        self.config = config
        super().__init__((config.http_host, config.http_port), P6Handler)


class P6Handler(BaseHTTPRequestHandler):
    server_version = "P6-Firma-HTTP/1.0"
    sys_version = ""

    def log_message(self, formato, *args):
        # Solo método, estado y ruta: nunca registrar contenido o tokens.
        pass

    def respuesta(self, codigo, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(cuerpo)
        self.close_connection = True

    def autorizado(self):
        valor = self.headers.get("Authorization", "")
        if not valor.startswith("Bearer "):
            return False
        token = valor[7:]
        edge_key = self.headers.get("X-P6-Edge-Key", "")
        cfg = self.server.config
        if not token.isascii() or not edge_key.isascii():
            return False
        bearer_valido = hmac.compare_digest(token, cfg.g10_token)
        edge_valida = hmac.compare_digest(edge_key, cfg.g10_edge_key)
        return bearer_valido and edge_valida

    def comprobar_autorizacion(self):
        if self.autorizado():
            return True
        self.respuesta(401, {"status": "ERROR", "code": "UNAUTHORIZED", "message": "Token requerido o inválido"})
        return False

    def do_GET(self):
        if not self.comprobar_autorizacion():
            return
        if urlsplit(self.path).path != "/api/v1/health":
            self.respuesta(404, {"status": "ERROR", "code": "NOT_FOUND"})
            return
        cfg = self.server.config
        try:
            # Solo prueba que el puerto TCP sea accesible, no valida claves o firmas.
            with socket.create_connection((cfg.tcp_host, cfg.tcp_port), timeout=2):
                pass
            self.respuesta(200, {"status": "OK", "api": "P6", "firmad_tcp": "reachable"})
        except OSError:
            self.respuesta(503, {"status": "ERROR", "code": "SIGNER_UNAVAILABLE"})

    def do_POST(self):
        if not self.comprobar_autorizacion():
            return
        ruta = urlsplit(self.path).path
        if ruta not in ("/api/v1/sign", "/api/v1/verify"):
            self.respuesta(404, {"status": "ERROR", "code": "NOT_FOUND"})
            return
        if self.headers.get("Transfer-Encoding"):
            self.respuesta(400, {"status": "ERROR", "code": "BAD_REQUEST", "message": "No se admite Transfer-Encoding"})
            return
        if self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower() != "application/json":
            self.respuesta(415, {"status": "ERROR", "code": "UNSUPPORTED_MEDIA_TYPE"})
            return
        try:
            longitud = int(self.headers.get("Content-Length", ""))
        except ValueError:
            self.respuesta(411, {"status": "ERROR", "code": "LENGTH_REQUIRED"})
            return
        if longitud < 0:
            self.respuesta(400, {"status": "ERROR", "code": "BAD_REQUEST"})
            return
        if longitud > MAX_BODY:
            self.respuesta(413, {"status": "ERROR", "code": "TOO_LARGE"})
            return
        try:
            self.connection.settimeout(10)
            contenido = self.rfile.read(longitud)
            if len(contenido) != longitud:
                raise ValueError("Cuerpo incompleto")
            solicitud = json.loads(contenido)
            if not isinstance(solicitud, dict):
                raise ValueError("Se espera un objeto JSON")
            identificador = solicitud.get("request_id")
            if not isinstance(identificador, str) or not (1 <= len(identificador) <= 64):
                raise ValueError("request_id debe tener de 1 a 64 caracteres")
            permitidas = {"request_id", "data_b64"}
            if ruta == "/api/v1/verify":
                permitidas.add("signature_b64")
            if set(solicitud) != permitidas:
                raise ValueError("Campos obligatorios faltantes o desconocidos")
            if not validar_base64(solicitud["data_b64"], MAX_FILE):
                raise ValueError("El documento no puede estar vacío")
            if ruta == "/api/v1/verify":
                if len(validar_base64(solicitud["signature_b64"])) != 64:
                    raise ValueError("La firma Ed25519 debe contener 64 bytes")
            interno = {"request_id": identificador, "key_id": "demo-local",
                       "op": "SIGN" if ruta.endswith("/sign") else "VERIFY",
                       "data_b64": solicitud["data_b64"]}
            if ruta.endswith("/verify"):
                interno["signature_b64"] = solicitud["signature_b64"]
            resultado = consultar_firmad(self.server.config, interno)
        except OverflowError as e:
            self.respuesta(413, {"status": "ERROR", "code": "TOO_LARGE", "message": str(e)})
            return
        except (ValueError, TypeError, KeyError, UnicodeDecodeError, json.JSONDecodeError) as e:
            self.respuesta(400, {"status": "ERROR", "code": "BAD_REQUEST", "message": str(e)})
            return
        except (OSError, TimeoutError):
            self.respuesta(503, {"status": "ERROR", "code": "SIGNER_UNAVAILABLE"})
            return
        except RuntimeError:
            self.respuesta(502, {"status": "ERROR", "code": "BAD_GATEWAY"})
            return
        if resultado.get("status") == "ERROR":
            codigo = 422 if resultado.get("code") in ("BAD_REQUEST", "KEY_NOT_FOUND", "TOO_LARGE") else 502
        else:
            codigo = 200
        self.respuesta(codigo, resultado)


def main():
    configuracion = leer_configuracion()
    servidor = P6Server(configuracion)
    print(f"P6 API en http://{configuracion.http_host}:{configuracion.http_port} (solo red local del servidor por defecto)", flush=True)
    print(f"Núcleo C esperado: {configuracion.tcp_host}:{configuracion.tcp_port}", flush=True)
    try:
        servidor.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        pass
    finally:
        servidor.server_close()


if __name__ == "__main__":
    try:
        main()
    except ValueError as error:
        raise SystemExit(f"Configuración inválida: {error}")
