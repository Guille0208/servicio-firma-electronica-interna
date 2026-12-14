#!/usr/bin/env python3
"""Mide tiempos reales de SHA256 local y firma/verificación P6; no imprime credenciales.
NOTA: SHA-256 solo (antes) y firma Ed25519 (después) NO son tareas equivalentes
ni demuestran mejora de latencia: el segundo incluye verificación criptográfica.
"""
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
import os,time,hashlib,statistics,json,uuid,csv,sys
N=12
home=Path.home()
base=home/'firma_electronica/firmad_prototipo'
archivo=base/'ejemplo_informe.txt'
if not archivo.is_file(): sys.exit('No existe ejemplo_informe.txt en firmad_prototipo')
b=archivo.read_bytes()
if not b or len(b)>10*1024*1024: sys.exit('Documento vacío o mayor de 10 MiB')
p6env=(base/'integracion_p6/.env.p6').read_text(encoding='utf-8')
vars={}
for line in p6env.splitlines():
 if '=' in line and not line.lstrip().startswith('#'):
  k,v=line.split('=',1);vars[k.strip()]=v.strip().strip('\'"')
token=vars['P6_G10_TOKEN']
edge=(home/'.config/p6_ngrok/clave_g10.txt').read_text().strip()
baseurl='http://127.0.0.1:8056'

def peticion(path,payload):
 req=Request(baseurl+path,data=json.dumps(payload).encode(),headers={
 'Authorization':'Bearer '+token,'X-P6-Edge-Key':edge,'Content-Type':'application/json'},method='POST')
 with urlopen(req,timeout=15) as resp:
  data=json.load(resp)
  if resp.status!=200 or data.get('status')!='OK':raise RuntimeError('P6 rechazó solicitud')
 return data
sha=[];firmas=[];verificaciones=[]
for _ in range(N):
 t=time.perf_counter_ns();hashlib.sha256(b).hexdigest();sha.append((time.perf_counter_ns()-t)/1e6)
 data64=__import__('base64').b64encode(b).decode()
 t=time.perf_counter_ns();sg=peticion('/api/v1/sign',{'request_id':str(uuid.uuid4()),'data_b64':data64});firmas.append((time.perf_counter_ns()-t)/1e6)
 t=time.perf_counter_ns();vr=peticion('/api/v1/verify',{'request_id':str(uuid.uuid4()),'data_b64':data64,'signature_b64':sg['signature_b64']});verificaciones.append((time.perf_counter_ns()-t)/1e6)
 if vr.get('valid') is not True:raise RuntimeError('Firma inválida')
out=home/'p6_metricas_reales.csv'
with out.open('w',newline='',encoding='utf-8') as f:
 w=csv.writer(f);w.writerow(['iteracion','sha256_solo_ms','firmar_p6_ms','verificar_p6_ms'])
 for i in range(N):w.writerow([i+1,round(sha[i],3),round(firmas[i],3),round(verificaciones[i],3)])
os.chmod(out,0o600)
print('MÉTRICAS REALES - 12 ITERACIONES - DOC. DE LABORATORIO')
for name,serie in [('SHA-256 local (no equivale a firma)',sha),('Firma P6',firmas),('Verificación P6',verificaciones)]:
 print(name, 'media_ms=',round(statistics.mean(serie),3),'max_ms=',round(max(serie),3))
print('CSV privado:',out)
