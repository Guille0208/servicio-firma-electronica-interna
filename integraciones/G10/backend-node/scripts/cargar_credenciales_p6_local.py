#!/usr/bin/env python3
"""Copiar únicamente la pareja G10 desde P6 a .env local. No imprimir secretos.
Ejecutar en la VM donde están ambos sistemas; no utilizar para producción.
"""
from pathlib import Path
import os,re,tempfile
home=Path.home()
orig=home/'firma_electronica/firmad_prototipo/integracion_p6/.env.p6'
edge=home/'.config/p6_ngrok/clave_g10.txt'
dest=Path(__file__).resolve().parents[1]/'.env'
if not dest.is_file(): raise SystemExit('Primero configure backend-node/.env a partir de .env.example')
if not orig.is_file() or not edge.is_file(): raise SystemExit('Faltan las credenciales privadas de G10')
texto=orig.read_text(encoding='utf-8')
matches=re.findall(r'^\s*P6_G10_TOKEN\s*=\s*(.+?)\s*$',texto,re.M)
if len(matches)!=1: raise SystemExit('No se pudo identificar un token G10 único')
token=matches[0].strip().strip('"\'')
key=edge.read_text(encoding='utf-8').strip()
if len(token)<32 or len(key)<32: raise SystemExit('Credenciales incompletas')
s=dest.read_text(encoding='utf-8')
for k,v in [('P6_G10_TOKEN',token),('P6_G10_EDGE_KEY',key)]:
 pat=rf'(?m)^\s*{re.escape(k)}\s*=.*$'
 rep=f'{k}={v}'
 s,n=re.subn(pat,lambda m:rep,s)
 if n>1: raise SystemExit('Variable duplicada: '+k)
 if n==0:s+='\n'+rep+'\n'
if 'P6_BASE_URL=' not in s: s+='\nP6_BASE_URL=http://127.0.0.1:8056\n'
fd,temporal=tempfile.mkstemp(prefix='.env-p6-',dir=dest.parent)
try:
 os.fchmod(fd,0o600)
 with os.fdopen(fd,'w',encoding='utf-8') as f:
  f.write(s);f.flush();os.fsync(f.fileno())
 os.replace(temporal,dest)
finally:
 if os.path.exists(temporal):os.unlink(temporal)
print('Se configuraron únicamente las credenciales G10 en backend-node/.env (permisos 600).')
print('No se ha modificado P6 ni se han mostrado secretos.')
