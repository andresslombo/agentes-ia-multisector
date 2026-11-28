#!/bin/sh
# Prepara n8n en el primer arranque y en cada "docker compose up":
#   1. Crea o actualiza las tres credenciales con los valores del .env.
#   2. Importa los flujos de n8n/workflows (los reemplaza si ya existían).
#   3. Publica los flujos de chat y de voz. La campaña queda inactiva.
set -e

node -e '
const e = process.env;
const credenciales = [
  { id: "llmCompatible001", name: "LLM (compatible con OpenAI)", type: "openAiApi",
    data: { apiKey: e.LLM_API_KEY || "sin-clave", url: e.LLM_BASE_URL } },
  { id: "apiNegocio000001", name: "API de negocio", type: "httpHeaderAuth",
    data: { name: "x-api-key", value: e.API_KEY } },
  { id: "pgMemoria0000001", name: "Postgres (memoria de chats)", type: "postgres",
    data: { host: "postgres", port: 5432, database: "n8n", user: "demo", password: e.POSTGRES_PASSWORD, ssl: "disable" } },
];
require("fs").writeFileSync("/tmp/credenciales.json", JSON.stringify(credenciales));
'

n8n import:credentials --input=/tmp/credenciales.json
rm -f /tmp/credenciales.json
n8n import:workflow --separate --input=/datos/workflows

for flujo in agente-isp agente-clinica agente-legal cierre-conversacion voz-clinica-funciones; do
  id=$(node -e "console.log(require('/datos/workflows/$flujo.json').id)")
  n8n publish:workflow --id="$id"
done
echo "n8n listo"
