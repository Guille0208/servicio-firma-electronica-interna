import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from integracion_p6.api import P6Handler, leer_configuracion


class AutorizacionG10(unittest.TestCase):
    def setUp(self):
        token = "t" * 40
        edge = "k" * 40
        self.env = {"P6_G10_TOKEN": token, "P6_G10_EDGE_KEY": edge}
        self.headers = {"Authorization": f"Bearer {token}", "X-P6-Edge-Key": edge}

    def autorizada(self, headers):
        with patch.dict(os.environ, self.env, clear=True):
            handler = SimpleNamespace(
                headers=headers,
                server=SimpleNamespace(config=leer_configuracion()),
            )
        return P6Handler.autorizado(handler)

    def test_acepta_pareja_g10(self):
        self.assertTrue(self.autorizada(self.headers))

    def test_rechaza_solicitud_sin_clave_de_borde(self):
        self.assertFalse(self.autorizada({"Authorization": self.headers["Authorization"]}))

    def test_rechaza_bearer_de_otro_consumidor(self):
        self.assertFalse(self.autorizada({**self.headers, "Authorization": "Bearer " + "u" * 40}))

    def test_rechaza_configuracion_sin_clave_de_borde(self):
        with patch.dict(os.environ, {"P6_G10_TOKEN": self.env["P6_G10_TOKEN"]}, clear=True):
            with self.assertRaises(ValueError):
                leer_configuracion()

    def test_rechaza_escucha_fuera_de_loopback(self):
        with patch.dict(os.environ, {**self.env, "P6_HTTP_HOST": "0.0.0.0"}, clear=True):
            with self.assertRaises(ValueError):
                leer_configuracion()
