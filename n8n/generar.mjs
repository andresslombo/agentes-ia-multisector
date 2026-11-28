// Genera los flujos de n8n a partir de los prompts (n8n/prompts) y de la lista
// de herramientas de cada empresa. Editar un prompt y correr `node generar.mjs`
// es más fácil de revisar en git que tocar el JSON exportado de n8n.
//
//   node n8n/generar.mjs      → escribe n8n/workflows/*.json

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const leerPrompt = (sector, nombre) => readFileSync(join(raiz, 'prompts', sector, `${nombre}.md`), 'utf8').trim();

// Identificadores estables: el mismo nombre produce el mismo id en cada corrida,
// así un cambio de prompt no reescribe todo el archivo.
const idDe = (texto) => {
  const h = createHash('sha1').update(texto).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

// Credenciales que crea el contenedor de importación (ver n8n/importar.sh).
const CRED = {
  llm: { openAiApi: { id: 'llmCompatible001', name: 'LLM (compatible con OpenAI)' } },
  api: { httpHeaderAuth: { id: 'apiNegocio000001', name: 'API de negocio' } },
  pg: { postgres: { id: 'pgMemoria0000001', name: 'Postgres (memoria de chats)' } },
};

const FECHA_HOY =
  "Hoy es {{ $now.setZone('America/Bogota').setLocale('es').toFormat(\"cccc d 'de' LLLL 'de' yyyy\") }} " +
  "({{ $now.setZone('America/Bogota').toFormat('yyyy-MM-dd') }}) y son las " +
  "{{ $now.setZone('America/Bogota').toFormat('HH:mm') }} en Bogotá.";

const MENSAJE = "={{ $('Entrada').first().json.mensaje }}";
const SESION = "={{ $('Entrada').first().json.sesion }}";

// ---------------------------------------------------------------------------
// Herramientas: cada una es una ruta de la API de negocio.
// ---------------------------------------------------------------------------

const p = (nombre, descripcion, tipo = 'string') =>
  `={{ $fromAI('${nombre}', \`${descripcion}\`, '${tipo}') }}`;

const DOC = ['documento', 'Número de documento de la persona, solo dígitos'];

const HERRAMIENTAS = {
  listar_planes: { desc: 'Lista los planes de internet con velocidad y precio mensual.', metodo: 'GET', ruta: '/isp/planes' },
  consultar_cobertura: {
    desc: 'Indica si hay cobertura en un municipio y, opcionalmente, un barrio.', metodo: 'GET', ruta: '/isp/cobertura',
    query: [['municipio', 'Municipio que indicó el cliente'], ['barrio', 'Barrio que indicó el cliente; vacío si no lo dijo']],
  },
  consultar_cliente: { desc: 'Busca un cliente por documento: nombre, plan y estado del servicio.', metodo: 'GET', ruta: '/isp/clientes', query: [DOC] },
  estado_de_cuenta: { desc: 'Devuelve saldo pendiente y facturas (id, periodo, valor, vencimiento, estado) de un cliente.', metodo: 'GET', ruta: '/isp/estado-cuenta', query: [DOC] },
  reportar_pago: {
    desc: 'Reporta el pago de una factura con la referencia del comprobante. La factura queda en verificación.', metodo: 'POST', ruta: '/isp/pagos',
    body: [['facturaId', 'Id numérico de la factura que se paga', 'number'], ['referencia', 'Referencia o número de aprobación del comprobante'], ['valor', 'Valor pagado en pesos, solo dígitos', 'number']],
  },
  crear_ticket: {
    desc: 'Crea un ticket de soporte técnico y devuelve su número.', metodo: 'POST', ruta: '/isp/tickets',
    body: [DOC, ['tipo', 'Uno de: sin_servicio, lentitud, intermitencia, cambio_clave, traslado, otro'], ['descripcion', 'Resumen de la falla en una o dos frases']],
  },

  listar_servicios: { desc: 'Lista servicios de la clínica con id, especialidad, precio y preparación.', metodo: 'GET', ruta: '/clinica/servicios' },
  buscar_paciente: { desc: 'Busca un paciente por documento.', metodo: 'GET', ruta: '/clinica/pacientes', query: [DOC] },
  registrar_paciente: {
    desc: 'Registra un paciente nuevo.', metodo: 'POST', ruta: '/clinica/pacientes',
    body: [DOC, ['nombre', 'Nombre completo del paciente'], ['telefono', 'Teléfono de contacto, solo dígitos']],
  },
  consultar_disponibilidad: {
    desc: 'Horas libres por profesional para una especialidad en una fecha.', metodo: 'GET', ruta: '/clinica/disponibilidad',
    query: [['especialidad', 'Especialidad exacta, como aparece en listar_servicios'], ['fecha', 'Fecha en formato AAAA-MM-DD']],
  },
  agendar_cita: {
    desc: 'Agenda una cita en una franja libre.', metodo: 'POST', ruta: '/clinica/citas',
    body: [DOC, ['servicioId', 'Id del servicio', 'number'], ['profesionalId', 'Id del profesional devuelto por consultar_disponibilidad', 'number'],
      ['fecha', 'Fecha AAAA-MM-DD'], ['hora', 'Hora HH:mm devuelta como disponible']],
  },
  citas_del_paciente: { desc: 'Lista las citas activas de un paciente con su id.', metodo: 'GET', ruta: '/clinica/citas', query: [DOC] },
  actualizar_cita: {
    desc: 'Confirma, cancela o reprograma una cita. Para reprogramar envía fecha y hora nuevas; en otro caso déjalas vacías.', metodo: 'PATCH',
    ruta: "/clinica/citas/{{ $fromAI('citaId', `Id de la cita`, 'number') }}",
    body: [['accion', 'Una de: confirmar, cancelar, reprogramar'], ['fecha', 'Nueva fecha AAAA-MM-DD, solo al reprogramar'], ['hora', 'Nueva hora HH:mm, solo al reprogramar']],
  },

  casos_del_cliente: { desc: 'Lista los procesos de un cliente del bufete con radicado, estado y última actuación.', metodo: 'GET', ruta: '/legal/casos', query: [DOC] },
  consultar_disponibilidad_bufete: {
    nombre: 'consultar_disponibilidad', desc: 'Horas con cupo para consultas en una fecha.', metodo: 'GET', ruta: '/legal/disponibilidad',
    query: [['fecha', 'Fecha en formato AAAA-MM-DD']],
  },
  agendar_consulta: {
    desc: 'Agenda una consulta con un abogado.', metodo: 'POST', ruta: '/legal/consultas',
    body: [['nombre', 'Nombre completo'], ['telefono', 'Teléfono, solo dígitos'], ['documento', 'Documento si ya es cliente; vacío si no lo es'],
      ['area', 'Una de: laboral, familia, transito, civil'], ['motivo', 'Motivo de la consulta en una frase'], ['modalidad', 'presencial o virtual'],
      ['fecha', 'Fecha AAAA-MM-DD'], ['hora', 'Hora HH:mm con cupo']],
  },
  consultas_por_telefono: { desc: 'Consultas activas asociadas a un teléfono, con su id.', metodo: 'GET', ruta: '/legal/consultas', query: [['telefono', 'Teléfono, solo dígitos']] },
  actualizar_consulta: {
    desc: 'Confirma, cancela o reprograma una consulta. Para reprogramar envía fecha y hora nuevas.', metodo: 'PATCH',
    ruta: "/legal/consultas/{{ $fromAI('consultaId', `Id de la consulta`, 'number') }}",
    body: [['accion', 'Una de: confirmar, cancelar, reprogramar'], ['fecha', 'Nueva fecha AAAA-MM-DD, solo al reprogramar'], ['hora', 'Nueva hora HH:mm, solo al reprogramar']],
  },
};

// ---------------------------------------------------------------------------
// Empresas: categorías del clasificador y agente que atiende cada una.
// ---------------------------------------------------------------------------

const EMPRESAS = {
  isp: {
    nombre: 'Conecta Fibra',
    agentes: {
      ventas: ['listar_planes', 'consultar_cobertura'],
      soporte: ['consultar_cliente', 'crear_ticket'],
      facturacion: ['estado_de_cuenta', 'reportar_pago'],
    },
  },
  clinica: {
    nombre: 'Clínica Santa Aurora',
    agentes: {
      citas: ['listar_servicios', 'buscar_paciente', 'registrar_paciente', 'consultar_disponibilidad', 'agendar_cita', 'citas_del_paciente', 'actualizar_cita'],
      informacion: ['listar_servicios'],
    },
  },
  legal: {
    nombre: 'Bufete Rivera & Asociados',
    agentes: {
      caso: ['casos_del_cliente'],
      agenda: ['consultar_disponibilidad_bufete', 'agendar_consulta', 'consultas_por_telefono', 'actualizar_consulta'],
    },
  },
};

// ---------------------------------------------------------------------------
// Constructores de nodos
// ---------------------------------------------------------------------------

function modelo(nombre, posicion) {
  return {
    parameters: { model: { __rl: true, value: '={{ $env.LLM_MODEL }}', mode: 'id' }, options: { temperature: 0.2 } },
    type: '@n8n/n8n-nodes-langchain.lmChatOpenAi', typeVersion: 1.2, position: posicion,
    id: idDe(nombre), name: nombre, credentials: CRED.llm,
  };
}

function memoria(nombre, sector, posicion, sufijo = '') {
  return {
    parameters: {
      sessionIdType: 'customKey',
      sessionKey: sufijo ? `={{ $('Entrada').first().json.sesion }}${sufijo}` : SESION,
      tableName: `chat_${sector}`,
      contextWindowLength: 20,
    },
    type: '@n8n/n8n-nodes-langchain.memoryPostgresChat', typeVersion: 1.3, position: posicion,
    id: idDe(nombre), name: nombre, credentials: CRED.pg,
  };
}

// n8n usa el nombre del nodo como nombre de la herramienta que ve el modelo, así
// que se deja tal cual el del prompt. Solo cuando dos agentes del mismo flujo
// comparten herramienta se le agrega el agente, porque los nombres de nodo no se
// pueden repetir.
function herramienta(clave, prefijo, posicion, repetida) {
  const h = HERRAMIENTAS[clave];
  const base = h.nombre ?? clave;
  const nombre = repetida ? `${base}_${prefijo}` : base;
  const parametros = {
    toolDescription: h.desc,
    method: h.metodo,
    url: `={{ $env.API_URL }}${h.ruta}`,
    authentication: 'genericCredentialType',
    genericAuthType: 'httpHeaderAuth',
    options: {},
  };
  if (h.query) {
    parametros.sendQuery = true;
    parametros.queryParameters = { parameters: h.query.map(([n, d, t]) => ({ name: n, value: p(n, d, t) })) };
  }
  if (h.body) {
    parametros.sendBody = true;
    parametros.bodyParameters = { parameters: h.body.map(([n, d, t]) => ({ name: n, value: p(n, d, t) })) };
  }
  return {
    parameters: parametros, type: 'n8n-nodes-base.httpRequestTool', typeVersion: 4.4, position: posicion,
    id: idDe(`${prefijo}:${nombre}`), name: nombre, credentials: CRED.api,
  };
}

function agente(nombre, systemMessage, posicion, texto = MENSAJE) {
  return {
    parameters: { promptType: 'define', text: texto, options: { systemMessage: `=${FECHA_HOY}\n\n${systemMessage}` } },
    type: '@n8n/n8n-nodes-langchain.agent', typeVersion: 3.1, position: posicion, id: idDe(nombre), name: nombre,
  };
}

const conectar = (conexiones, desde, hacia, tipo = 'main', salida = 0) => {
  conexiones[desde] ??= {};
  conexiones[desde][tipo] ??= [];
  while (conexiones[desde][tipo].length <= salida) conexiones[desde][tipo].push([]);
  conexiones[desde][tipo][salida].push({ node: hacia, type: tipo, index: 0 });
};

// ---------------------------------------------------------------------------
// Flujo de chat por empresa
// ---------------------------------------------------------------------------

function flujoChat(sector) {
  const empresa = EMPRESAS[sector];
  const categorias = [...Object.keys(empresa.agentes), 'humano'];
  const nodos = [];
  const c = {};

  nodos.push({
    parameters: { httpMethod: 'POST', path: `${sector}/chat`, responseMode: 'responseNode', options: {} },
    type: 'n8n-nodes-base.webhook', typeVersion: 2.1, position: [0, 300], id: idDe(`${sector}:webhook`),
    name: 'Webhook', webhookId: idDe(`${sector}:webhookId`),
  });
  nodos.push({
    parameters: {
      assignments: {
        assignments: [
          { id: idDe(`${sector}:a1`), name: 'sesion', value: '={{ String($json.body.sesion ?? "").trim() }}', type: 'string' },
          { id: idDe(`${sector}:a2`), name: 'mensaje', value: '={{ String($json.body.mensaje ?? "").trim() }}', type: 'string' },
        ],
      },
      options: {},
    },
    type: 'n8n-nodes-base.set', typeVersion: 3.4, position: [220, 300], id: idDe(`${sector}:entrada`), name: 'Entrada',
  });
  conectar(c, 'Webhook', 'Entrada');

  nodos.push(agente('Clasificador', leerPrompt(sector, 'clasificador'), [440, 300]));
  nodos.push(modelo('Modelo clasificador', [380, 520]));
  nodos.push(memoria('Memoria clasificador', sector, [520, 520], ':clasificador'));
  conectar(c, 'Entrada', 'Clasificador');
  conectar(c, 'Modelo clasificador', 'Clasificador', 'ai_languageModel');
  conectar(c, 'Memoria clasificador', 'Clasificador', 'ai_memory');

  // El modelo debería devolver solo JSON, pero a veces lo envuelve en texto o
  // en ```json. Se extrae la categoría y, si no es válida, se usa la primera.
  nodos.push({
    parameters: {
      jsCode: [
        `const validas = ${JSON.stringify(categorias)};`,
        "const salida = String($input.first().json.output ?? '');",
        "const encontrada = salida.match(/\"categoria\"\\s*:\\s*\"([a-z_]+)\"/);",
        'const categoria = encontrada && validas.includes(encontrada[1]) ? encontrada[1] : validas[0];',
        'return [{ json: { categoria } }];',
      ].join('\n'),
    },
    type: 'n8n-nodes-base.code', typeVersion: 2, position: [660, 300], id: idDe(`${sector}:leer`), name: 'Leer categoría',
  });
  conectar(c, 'Clasificador', 'Leer categoría');

  nodos.push({
    parameters: {
      rules: {
        values: categorias.map((cat) => ({
          conditions: {
            options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 3 },
            conditions: [{
              id: idDe(`${sector}:regla:${cat}`), leftValue: '={{ $json.categoria }}', rightValue: cat,
              operator: { type: 'string', operation: 'equals' },
            }],
            combinator: 'and',
          },
          renameOutput: true, outputKey: cat,
        })),
      },
      options: {},
    },
    type: 'n8n-nodes-base.switch', typeVersion: 3.2, position: [880, 300], id: idDe(`${sector}:ruta`), name: 'Ruta',
  });
  conectar(c, 'Leer categoría', 'Ruta');

  const usos = Object.values(empresa.agentes).flat().reduce((m, h) => m.set(h, (m.get(h) ?? 0) + 1), new Map());
  const xRespuesta = 1600;
  Object.entries(empresa.agentes).forEach(([cat, herramientas], i) => {
    const y = i * 420;
    const nombreAgente = `Agente ${cat}`;
    nodos.push(agente(nombreAgente, leerPrompt(sector, cat), [1120, y]));
    nodos.push(modelo(`Modelo ${cat}`, [1040, y + 220]));
    nodos.push(memoria(`Memoria ${cat}`, sector, [1180, y + 220]));
    conectar(c, 'Ruta', nombreAgente, 'main', i);
    conectar(c, `Modelo ${cat}`, nombreAgente, 'ai_languageModel');
    conectar(c, `Memoria ${cat}`, nombreAgente, 'ai_memory');
    herramientas.forEach((h, k) => {
      const nodo = herramienta(h, cat, [1320 + k * 140, y + 220], usos.get(h) > 1);
      nodos.push(nodo);
      conectar(c, nodo.name, nombreAgente, 'ai_tool');
    });
    conectar(c, nombreAgente, 'Armar respuesta');
  });

  nodos.push({
    parameters: {
      assignments: {
        assignments: [{
          id: idDe(`${sector}:humano`), name: 'output', type: 'string',
          value: 'Te comunico con una persona de nuestro equipo para que te ayude. Un momento, por favor. [TRANSFERIR]',
        }],
      },
      options: {},
    },
    type: 'n8n-nodes-base.set', typeVersion: 3.4, position: [1120, categorias.length * 420 - 420],
    id: idDe(`${sector}:transferencia`), name: 'Transferir a una persona',
  });
  conectar(c, 'Ruta', 'Transferir a una persona', 'main', categorias.length - 1);
  conectar(c, 'Transferir a una persona', 'Armar respuesta');

  // Los agentes marcan [TRANSFERIR] cuando hay que pasar a una persona. La marca
  // se quita del texto y viaja como bandera, para que el canal (WhatsApp, la
  // plataforma de chat) asigne un asesor.
  nodos.push({
    parameters: {
      jsCode: [
        "const salida = String($input.first().json.output ?? '');",
        "const transferir = salida.includes('[TRANSFERIR]');",
        "const respuesta = salida.replace('[TRANSFERIR]', '').trim();",
        "const categoria = $('Leer categoría').first().json.categoria;",
        'return [{ json: { respuesta, categoria, transferir } }];',
      ].join('\n'),
    },
    type: 'n8n-nodes-base.code', typeVersion: 2, position: [xRespuesta, 300], id: idDe(`${sector}:armar`), name: 'Armar respuesta',
  });
  nodos.push({
    parameters: { options: {} },
    type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.5, position: [xRespuesta + 220, 300],
    id: idDe(`${sector}:responder`), name: 'Responder',
  });
  conectar(c, 'Armar respuesta', 'Responder');

  return {
    name: `Agente ${empresa.nombre} (chat)`,
    nodes: nodos,
    connections: c,
    settings: { executionOrder: 'v1', saveDataErrorExecution: 'all', saveDataSuccessExecution: 'none' },
    active: false,
    id: idDe(`flujo:${sector}`).replace(/-/g, '').slice(0, 16),
    tags: [],
  };
}

// ---------------------------------------------------------------------------
// Registro de cierre de conversaciones (lo usan los tres canales)
// ---------------------------------------------------------------------------

function flujoCierre() {
  const c = {};
  conectar(c, 'Webhook', 'Guardar en la API');
  conectar(c, 'Guardar en la API', 'Responder');
  return {
    name: 'Registrar cierre de conversación',
    nodes: [
      {
        parameters: { httpMethod: 'POST', path: 'conversaciones/cierre', responseMode: 'responseNode', options: {} },
        type: 'n8n-nodes-base.webhook', typeVersion: 2.1, position: [0, 0], id: idDe('cierre:webhook'),
        name: 'Webhook', webhookId: idDe('cierre:webhookId'),
      },
      {
        parameters: {
          method: 'POST', url: '={{ $env.API_URL }}/conversaciones',
          authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
          sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.body) }}', options: {},
        },
        type: 'n8n-nodes-base.httpRequest', typeVersion: 4.3, position: [220, 0], id: idDe('cierre:http'),
        name: 'Guardar en la API', credentials: CRED.api,
      },
      {
        parameters: { options: {} },
        type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.5, position: [440, 0], id: idDe('cierre:responder'), name: 'Responder',
      },
    ],
    connections: c,
    settings: { executionOrder: 'v1' },
    active: false,
    id: idDe('flujo:cierre').replace(/-/g, '').slice(0, 16),
    tags: [],
  };
}

// ---------------------------------------------------------------------------
// Voz: funciones que llama el agente de Retell durante la llamada
// ---------------------------------------------------------------------------

// Una sola URL para todas las funciones: Retell envía { name, args, call } y el
// Switch decide a qué ruta de la API va. Cada respuesta vuelve tal cual al
// agente, incluidos los errores de la API, para que pueda explicarlos.
const LLAMADAS_VOZ = {
  buscar_citas: { metodo: 'GET', ruta: '/clinica/citas', query: { documento: '={{ $json.args.documento }}' } },
  consultar_disponibilidad: {
    metodo: 'GET', ruta: '/clinica/disponibilidad',
    query: { especialidad: '={{ $json.args.especialidad }}', fecha: '={{ $json.args.fecha }}' },
  },
  confirmar_cita: { metodo: 'PATCH', ruta: '/clinica/citas/{{ $json.args.cita_id }}', body: { accion: 'confirmar' } },
  cancelar_cita: { metodo: 'PATCH', ruta: '/clinica/citas/{{ $json.args.cita_id }}', body: { accion: 'cancelar' } },
  reprogramar_cita: {
    metodo: 'PATCH', ruta: '/clinica/citas/{{ $json.args.cita_id }}',
    body: { accion: 'reprogramar', fecha: '={{ $json.args.fecha }}', hora: '={{ $json.args.hora }}' },
  },
};

function flujoVozClinica() {
  const c = {};
  const funciones = Object.keys(LLAMADAS_VOZ);
  const nodos = [
    {
      parameters: { httpMethod: 'POST', path: 'voz/clinica', responseMode: 'responseNode', options: {} },
      type: 'n8n-nodes-base.webhook', typeVersion: 2.1, position: [0, 300], id: idDe('voz:webhook'),
      name: 'Webhook', webhookId: idDe('voz:webhookId'),
    },
    {
      // La clave compartida llega en la cabecera x-retell-secret (se configura en
      // cada función de Retell) o, si la cabecera no llega, en ?k= de la URL.
      parameters: {
        jsCode: [
          'const { headers = {}, query = {}, body = {} } = $input.first().json;',
          "const clave = headers['x-retell-secret'] ?? query.k ?? '';",
          "const autorizado = Boolean($env.RETELL_SECRET) && clave === $env.RETELL_SECRET;",
          'return [{ json: { autorizado, nombre: body.name ?? \'\', args: body.args ?? {} } }];',
        ].join('\n'),
      },
      type: 'n8n-nodes-base.code', typeVersion: 2, position: [220, 300], id: idDe('voz:validar'), name: 'Validar clave',
    },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 },
          conditions: [{ id: idDe('voz:if'), leftValue: '={{ $json.autorizado }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }],
          combinator: 'and',
        },
        options: {},
      },
      type: 'n8n-nodes-base.if', typeVersion: 2.3, position: [440, 300], id: idDe('voz:autorizado'), name: '¿Autorizado?',
    },
    {
      parameters: {
        rules: {
          values: funciones.map((f) => ({
            conditions: {
              options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 3 },
              conditions: [{ id: idDe(`voz:regla:${f}`), leftValue: '={{ $json.nombre }}', rightValue: f, operator: { type: 'string', operation: 'equals' } }],
              combinator: 'and',
            },
            renameOutput: true, outputKey: f,
          })),
        },
        options: { fallbackOutput: 'extra', renameFallbackOutput: 'desconocida' },
      },
      type: 'n8n-nodes-base.switch', typeVersion: 3.2, position: [660, 200], id: idDe('voz:ruta'), name: 'Función',
    },
    {
      // Si la API devuelve una lista, n8n la parte en un ítem por elemento: se
      // vuelve a armar para que el agente reciba todas las citas, no solo la primera.
      parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($input.all().length > 1 ? $input.all().map((i) => i.json) : $input.first().json) }}', options: {} },
      type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.5, position: [1100, 300], id: idDe('voz:responder'), name: 'Responder',
    },
    {
      parameters: { respondWith: 'json', responseBody: '{"error":"No autorizado"}', options: { responseCode: 401 } },
      type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.5, position: [660, 520], id: idDe('voz:401'), name: 'Rechazar',
    },
    {
      parameters: { respondWith: 'json', responseBody: '{"error":"Función desconocida"}', options: { responseCode: 400 } },
      type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.5, position: [880, 760], id: idDe('voz:400'), name: 'Función desconocida',
    },
  ];
  conectar(c, 'Webhook', 'Validar clave');
  conectar(c, 'Validar clave', '¿Autorizado?');
  conectar(c, '¿Autorizado?', 'Función', 'main', 0);
  conectar(c, '¿Autorizado?', 'Rechazar', 'main', 1);
  conectar(c, 'Función', 'Función desconocida', 'main', funciones.length);

  funciones.forEach((f, i) => {
    const l = LLAMADAS_VOZ[f];
    const parametros = {
      method: l.metodo, url: `={{ $env.API_URL }}${l.ruta}`,
      authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
      options: { response: { response: { neverError: true } } },
    };
    if (l.query) {
      parametros.sendQuery = true;
      parametros.queryParameters = { parameters: Object.entries(l.query).map(([name, value]) => ({ name, value })) };
    }
    if (l.body) {
      parametros.sendBody = true;
      parametros.bodyParameters = { parameters: Object.entries(l.body).map(([name, value]) => ({ name, value })) };
    }
    const nombre = `API ${f}`;
    nodos.push({
      parameters: parametros, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.3, position: [880, i * 140],
      id: idDe(`voz:http:${f}`), name: nombre, credentials: CRED.api,
    });
    conectar(c, 'Función', nombre, 'main', i);
    conectar(c, nombre, 'Responder');
  });

  return {
    name: 'Voz Clínica Santa Aurora (funciones de Retell)',
    nodes: nodos, connections: c,
    settings: { executionOrder: 'v1', saveDataSuccessExecution: 'none' },
    active: false, id: idDe('flujo:voz').replace(/-/g, '').slice(0, 16), tags: [],
  };
}

// Campaña saliente: cada tarde llama a quienes tienen cita mañana para que la
// confirmen. Viene inactiva porque las llamadas de Retell cuestan.
function flujoCampana() {
  const c = {};
  conectar(c, 'Todos los días 5 p. m.', 'Fecha de mañana');
  conectar(c, 'Fecha de mañana', 'Citas por confirmar');
  conectar(c, 'Citas por confirmar', 'Llamar con Retell');
  return {
    name: 'Voz Clínica Santa Aurora (campaña de confirmación)',
    nodes: [
      {
        parameters: { rule: { interval: [{ field: 'cronExpression', expression: '0 17 * * *' }] } },
        type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.3, position: [0, 0], id: idDe('campana:cron'), name: 'Todos los días 5 p. m.',
      },
      {
        parameters: {
          assignments: { assignments: [{ id: idDe('campana:fecha'), name: 'fecha', type: 'string',
            value: "={{ $now.setZone('America/Bogota').plus({ days: 1 }).toFormat('yyyy-MM-dd') }}" }] },
          options: {},
        },
        type: 'n8n-nodes-base.set', typeVersion: 3.4, position: [220, 0], id: idDe('campana:manana'), name: 'Fecha de mañana',
      },
      {
        // La API devuelve una lista; n8n la convierte en un ítem por cita.
        parameters: {
          url: '={{ $env.API_URL }}/clinica/citas/por-confirmar', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth',
          sendQuery: true, queryParameters: { parameters: [{ name: 'fecha', value: '={{ $json.fecha }}' }] }, options: {},
        },
        type: 'n8n-nodes-base.httpRequest', typeVersion: 4.3, position: [440, 0], id: idDe('campana:citas'),
        name: 'Citas por confirmar', credentials: CRED.api,
      },
      {
        parameters: {
          method: 'POST', url: 'https://api.retellai.com/v2/create-phone-call',
          sendHeaders: true, headerParameters: { parameters: [{ name: 'Authorization', value: '=Bearer {{ $env.RETELL_API_KEY }}' }] },
          sendBody: true, specifyBody: 'json',
          jsonBody: '={{ JSON.stringify({ from_number: $env.RETELL_FROM_NUMBER, to_number: "+57" + $json.paciente.telefono, override_agent_id: $env.RETELL_AGENT_ID, retell_llm_dynamic_variables: { nombre: $json.paciente.nombre.split(" ")[0], documento: $json.paciente.documento, cita_id: String($json.id), servicio: $json.servicio.nombre, profesional: $json.profesional.nombre, fecha: $json.fecha, hora: $json.hora } }) }}',
          options: { batching: { batch: { batchSize: 1, batchInterval: 20000 } } },
        },
        type: 'n8n-nodes-base.httpRequest', typeVersion: 4.3, position: [660, 0], id: idDe('campana:retell'), name: 'Llamar con Retell',
      },
    ],
    connections: c,
    settings: { executionOrder: 'v1', timezone: 'America/Bogota' },
    active: false, id: idDe('flujo:campana').replace(/-/g, '').slice(0, 16), tags: [],
  };
}

// ---------------------------------------------------------------------------

const salida = join(raiz, 'workflows');
mkdirSync(salida, { recursive: true });
const flujos = {
  'agente-isp.json': flujoChat('isp'),
  'agente-clinica.json': flujoChat('clinica'),
  'agente-legal.json': flujoChat('legal'),
  'cierre-conversacion.json': flujoCierre(),
  'voz-clinica-funciones.json': flujoVozClinica(),
  'voz-clinica-campana.json': flujoCampana(),
};
for (const [archivo, flujo] of Object.entries(flujos)) {
  writeFileSync(join(salida, archivo), `${JSON.stringify(flujo, null, 2)}\n`);
  console.log(`${archivo}: ${flujo.nodes.length} nodos`);
}
