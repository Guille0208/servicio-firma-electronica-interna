#!/usr/bin/env bash
# Tests del parche G10 en el codigo del paquete; no tocan tu base ni P6.
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$KIT/copia_G10_integrada/Paquete-Final-Integracion/backend-node"
node --check src/server.js
node --check src/services/p6.service.js
node --check src/controllers/p6-integracion.controller.js
node --check src/routes/p6-integracion.routes.js
node --test tests/p6*.test.js
