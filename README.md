# Agentes de IA multisector

Agentes conversacionales y de voz para tres empresas ficticias, conectados a sus sistemas de negocio a través de una API, orquestados con **n8n** y supervisados desde un panel web. Todo se levanta con un comando y funciona con un modelo gratuito.

| Empresa ficticia | Canal | Qué resuelven los agentes |
|---|---|---|
| **Conecta Fibra**, proveedor de internet | Chat | Planes y cobertura, fallas técnicas con creación de tickets, saldo y reporte de pagos |
| **Clínica Santa Aurora** | Chat y voz | Agendamiento, reprogramación y cancelación de citas; llamada de confirmación el día anterior |
| **Bufete Rivera & Asociados** | Chat | Estado de procesos y agenda de consultas con abogados |

> Todos los datos son inventados: empresas, personas, documentos y teléfonos.

## Arquitectura

```mermaid
flowchart LR
    U([Cliente por chat]) -->|webhook| N[n8n · main]
    V([Paciente por teléfono]) <--> R[Retell AI]
    R -->|funciones| N
    N <-->|cola| Q[(Redis)]
    Q <--> W[n8n · worker]
    W --> C{{Clasificador}}
    C --> A1[Agente ventas]
    C --> A2[Agente soporte]
    C --> A3[Agente facturación]
    A1 & A2 & A3 -->|tool calling| API[API de negocio · NestJS]
    A1 & A2 & A3 <--> L[[LLM: Gemini u Ollama]]
    W <--> M[(PostgreSQL · memoria de chats)]
    API --> DB[(PostgreSQL · datos de negocio)]
    P[Panel · React] -->|/api| API
```

Cada mensaje pasa por un **clasificador** que decide qué agente especializado lo atiende. Cada agente tiene su propio prompt, memoria por sesión y solo las herramientas que necesita. Por ejemplo, el de ventas no puede tocar facturas. Las herramientas son rutas de la API, así que el modelo nunca inventa un precio, una cita o un saldo: los consulta.

Cuando un agente decide que el caso necesita a una persona, añade la marca `[TRANSFERIR]`. El flujo la quita del texto y la devuelve como bandera, para que el canal asigne un asesor.

## Qué muestra cada parte

| Carpeta | Contenido | Tecnología |
|---|---|---|
| [`n8n/`](n8n) | Flujos de los tres agentes, funciones de voz y campaña saliente, generados desde los prompts en [`n8n/prompts`](n8n/prompts) | n8n en modo cola, AI Agents, tool calling, memoria en PostgreSQL |
| [`api/`](api) | Clientes, facturas, tickets, citas, agenda por franjas y métricas, con validación y pruebas | NestJS 12, TypeScript, TypeORM, Zod, Vitest |
| [`web/`](web) | Panel con métricas, conversaciones y operación de las tres empresas | React 19, Vite, Recharts |
| [`voz/`](voz) | Prompt y funciones del agente de voz de confirmación de citas | Retell AI |
| [`docker-compose.yml`](docker-compose.yml) | n8n (main y worker), Redis, PostgreSQL, API, panel y Ollama opcional | Docker Compose |
| [`.github/workflows`](.github/workflows) | Lint, pruebas y build en cada push | GitHub Actions |

## Ponerlo a andar

Necesitas [Docker Desktop](https://www.docker.com/products/docker-desktop/) y, para el modelo, una de estas dos opciones sin costo:

- **Gemini**: una API key gratuita de [Google AI Studio](https://aistudio.google.com/apikey).
- **Ollama**: corre el modelo en tu equipo, sin claves. Pide al menos 8 GB de RAM libres.

```bash
cp .env.example .env          # y completa LLM_API_KEY (o usa la opción de Ollama)
docker compose up -d --build  # con Ollama: docker compose --profile ollama up -d --build
```

| Servicio | URL |
|---|---|
| Panel | http://localhost:8080 |
| n8n | http://localhost:5678 (la primera vez pide crear el usuario dueño) |
| API | http://localhost:3000 (cabecera `x-api-key`) |

En el primer arranque, el contenedor `n8n-importar` crea las credenciales desde el `.env`, importa los flujos y los publica.

### Conversar con los agentes

```bash
node scripts/chat.mjs isp        # o clinica, o legal
```

Documentos ficticios para probar:

| Empresa | Documento | Situación |
|---|---|---|
| Conecta Fibra | `10031676` | Servicio suspendido, con dos facturas sin pagar |
| Conecta Fibra | `10000000` | Cliente activo |
| Clínica Santa Aurora | `52000000` | Paciente registrado |
| Bufete Rivera | `79003571` | Cliente con dos procesos |

Prueba, por ejemplo: *"hola, ¿tienen cobertura en Zipaquirá, barrio Algarra?"*, *"no tengo internet y el módem tiene una luz roja"* o *"quiero mover mi cita de dermatología para el jueves"*.

## Desarrollo sin Docker

La API arranca con una base en memoria si no hay `DATABASE_URL`, así que se puede trabajar sin instalar nada más:

```bash
cd api && npm install && npm run start:dev        # http://localhost:3000
cd web && npm install && API_KEY= npm run dev       # http://localhost:5173
```

```bash
cd api
npm test            # pruebas unitarias
npm run test:e2e    # recorre los flujos de los agentes contra la API
```

Para cambiar un prompt, edita el `.md` en `n8n/prompts` y regenera los flujos con `node n8n/generar.mjs`. La CI falla si el JSON no está al día con los prompts.

## Decisiones de diseño

- **Un agente por tarea, no uno que lo sabe todo.** Con prompts cortos y pocas herramientas, el modelo se equivoca menos al elegir y es más fácil de probar.
- **El modelo nunca calcula ni decide disponibilidad.** La API valida franjas, cupos y montos, y responde con errores claros (`409`, `400`) que el agente le explica al cliente.
- **Fechas como texto local.** Las citas se guardan como `2026-11-18` y `09:30` en hora de Bogotá, igual que las pide una persona, sin conversiones de zona horaria.
- **Datos personales mínimos.** El panel solo muestra los últimos cuatro dígitos del contacto, y n8n no guarda las ejecuciones exitosas.
- **LLM intercambiable.** Gemini y Ollama exponen la misma API que OpenAI, así que cambiar de modelo es cambiar tres variables del `.env`.

## Autor

**Carlos Andrés Lombo Nieto**, ingeniero de IA y automatización. [LinkedIn](https://www.linkedin.com/in/andreslombo07/)

Licencia [MIT](LICENSE).
