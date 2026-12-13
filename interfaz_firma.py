#!/usr/bin/env python3
"""Interfaz local para firmad. Ejecutar: python3 interfaz_firma.py.
En Ubuntu requiere python3-tk y el servidor firmad iniciado en 127.0.0.1:5050.
La firma Ed25519 se guarda en un JSON separado; no modifica el documento.
"""
import base64
import json
import queue
import threading
import tkinter as tk
import uuid
from pathlib import Path
from tkinter import filedialog, messagebox, ttk

from cliente import MAX_FILE, consulta


class InterfazFirma:
    def __init__(self, ventana):
        self.ventana = ventana
        ventana.title('Firma electrónica interna - UNAMBA')
        ventana.geometry('650x330')
        ventana.minsize(490, 300)
        self.documento = tk.StringVar()
        self.firma = tk.StringVar()
        self.estado = tk.StringVar(value='Selecciona un documento para comenzar.')
        self.resultados = queue.Queue()

        panel = ttk.Frame(ventana, padding=20)
        panel.pack(fill='both', expand=True)
        panel.columnconfigure(0, weight=1)
        ttk.Label(panel, text='Firma y verificación digital',
                  font=('TkDefaultFont', 17, 'bold')).grid(row=0, column=0, columnspan=2, sticky='w', pady=(0, 18))
        ttk.Label(panel, text='Documento PDF o TXT').grid(row=1, column=0, sticky='w')
        ttk.Entry(panel, textvariable=self.documento, state='readonly').grid(row=2, column=0, sticky='ew', pady=5)
        self.elegir_doc = ttk.Button(panel, text='Seleccionar', command=self.seleccionar_documento)
        self.elegir_doc.grid(row=2, column=1, padx=(8, 0))
        ttk.Label(panel, text='Archivo de firma JSON (para verificar)').grid(row=3, column=0, sticky='w', pady=(10, 0))
        ttk.Entry(panel, textvariable=self.firma, state='readonly').grid(row=4, column=0, sticky='ew', pady=5)
        self.elegir_firma = ttk.Button(panel, text='Seleccionar', command=self.seleccionar_firma)
        self.elegir_firma.grid(row=4, column=1, padx=(8, 0))
        acciones = ttk.Frame(panel)
        acciones.grid(row=5, column=0, columnspan=2, sticky='w', pady=15)
        self.boton_firmar = ttk.Button(acciones, text='Firmar documento', command=lambda: self.iniciar('SIGN'))
        self.boton_firmar.pack(side='left', padx=(0, 10))
        self.boton_verificar = ttk.Button(acciones, text='Verificar firma', command=lambda: self.iniciar('VERIFY'))
        self.boton_verificar.pack(side='left')
        self.etiqueta = ttk.Label(panel, textvariable=self.estado, wraplength=440)
        self.etiqueta.grid(row=6, column=0, columnspan=2, sticky='w')
        ttk.Label(panel, text='Ed25519 | Servicio local TCP | Firma JSON separada').grid(row=7, column=0, columnspan=2, sticky='w', pady=(12, 0))
        self.botones = (self.elegir_doc, self.elegir_firma, self.boton_firmar, self.boton_verificar)

    def seleccionar_documento(self):
        ruta = filedialog.askopenfilename(filetypes=[('PDF y TXT', '*.pdf *.txt')])
        if ruta:
            self.documento.set(ruta)
            self.firma.set('')
            self.estado.set('Documento seleccionado.')

    def seleccionar_firma(self):
        ruta = filedialog.askopenfilename(filetypes=[('Firma JSON', '*.json')])
        if ruta:
            self.firma.set(ruta)

    def iniciar(self, operacion):
        if not self.documento.get():
            messagebox.showwarning('Documento requerido', 'Selecciona un documento PDF o TXT.')
            return
        documento = Path(self.documento.get())
        if operacion == 'SIGN':
            ruta = filedialog.asksaveasfilename(defaultextension='.json',
                initialfile=documento.stem + '.firma.json', filetypes=[('Firma JSON', '*.json')])
        else:
            ruta = self.firma.get()
            if not ruta:
                messagebox.showwarning('Firma requerida', 'Selecciona el archivo de firma JSON.')
                return
        if not ruta:
            return
        firma = Path(ruta)
        for boton in self.botones:
            boton.state(['disabled'])
        self.etiqueta.configure(foreground='')
        self.estado.set('Consultando el servidor local...')
        # El trabajo de red ocurre en otro hilo para no congelar la interfaz.
        threading.Thread(target=self.procesar, args=(operacion, documento, firma), daemon=True).start()
        self.ventana.after(100, self.recibir_resultado)

    def procesar(self, operacion, documento, firma):
        try:
            if documento.suffix.lower() not in ('.pdf', '.txt') or firma.suffix.lower() != '.json':
                raise ValueError('Selecciona un documento PDF/TXT y una firma JSON.')
            if documento.resolve() == firma.resolve() or (firma.exists() and documento.samefile(firma)):
                raise ValueError('La firma y el documento deben ser archivos diferentes.')
            # Leer como máximo un byte adicional para comprobar el límite.
            with documento.open('rb') as archivo:
                contenido = archivo.read(MAX_FILE + 1)
            if not contenido or len(contenido) > MAX_FILE:
                raise ValueError('El documento debe tener al menos un byte y como máximo 720 KiB.')
            solicitud = {'request_id': 'gui-' + uuid.uuid4().hex, 'op': operacion,
                         'key_id': 'demo-local', 'data_b64': base64.b64encode(contenido).decode('ascii')}
            if operacion == 'VERIFY':
                datos = json.loads(firma.read_text(encoding='utf-8'))
                if not isinstance(datos, dict) or datos.get('alg') != 'Ed25519' or datos.get('key_id') != 'demo-local':
                    raise ValueError('El JSON no corresponde a la clave y algoritmo locales.')
                valor = datos.get('signature_b64')
                if not isinstance(valor, str) or len(base64.b64decode(valor, validate=True)) != 64:
                    raise ValueError('La firma no tiene un formato Ed25519 válido.')
                solicitud['signature_b64'] = valor
            respuesta = consulta(solicitud)
            if not isinstance(respuesta, dict) or respuesta.get('request_id') != solicitud['request_id']:
                raise RuntimeError('Respuesta inesperada del servidor.')
            if respuesta.get('status') != 'OK':
                raise RuntimeError('El servidor rechazó la solicitud: ' + str(respuesta.get('code', respuesta.get('error', 'Error desconocido'))))
            if operacion == 'SIGN':
                valor = respuesta.get('signature_b64')
                if (respuesta.get('alg') != 'Ed25519' or respuesta.get('key_id') != 'demo-local'
                        or not isinstance(valor, str) or len(base64.b64decode(valor, validate=True)) != 64):
                    raise RuntimeError('El servidor devolvió una firma inesperada.')
                # Modo exclusivo: no sobrescribir firmas existentes por accidente.
                with firma.open('x', encoding='utf-8') as archivo:
                    json.dump({'key_id': 'demo-local', 'alg': 'Ed25519', 'signature_b64': valor}, archivo, indent=2)
                self.resultados.put(('ok', 'Firma generada y guardada correctamente.', str(firma)))
            elif respuesta.get('valid') is True:
                self.resultados.put(('ok', 'FIRMA VÁLIDA: el documento coincide con la firma.', None))
            elif respuesta.get('valid') is False:
                self.resultados.put(('invalida', 'FIRMA INVÁLIDA: la firma no corresponde al documento.', None))
            else:
                raise RuntimeError('El servidor no devolvió un resultado de verificación válido.')
        except Exception as exc:
            self.resultados.put(('error', str(exc), None))

    def recibir_resultado(self):
        try:
            tipo, mensaje, ruta = self.resultados.get_nowait()
        except queue.Empty:
            self.ventana.after(100, self.recibir_resultado)
            return
        for boton in self.botones:
            boton.state(['!disabled'])
        self.etiqueta.configure(foreground='#166534' if tipo == 'ok' else '#b91c1c')
        self.estado.set(mensaje)
        if ruta:
            self.firma.set(ruta)
        if tipo == 'error':
            messagebox.showerror('No se pudo completar la operación', mensaje)


if __name__ == '__main__':
    raiz = tk.Tk()
    InterfazFirma(raiz)
    raiz.mainloop()
