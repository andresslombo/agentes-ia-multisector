#!/usr/bin/env node
// Chatea con un agente desde la terminal, como si fuera WhatsApp.
//
//   node scripts/chat.mjs isp        (también: clinica, legal)
//
// Al escribir "salir" registra el cierre de la conversación, y aparece en el panel.

import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const N8N = process.env.N8N_URL ?? 'http://localhost:5678';
const sector = process.argv[2] ?? 'isp';
const NOMBRES = { isp: 'Conecta Fibra', clinica: 'Clínica Santa Aurora', legal: 'Bufete Rivera & Asociados' };
if (!NOMBRES[sector]) {
  console.error('Uso: node scripts/chat.mjs isp|clinica|legal');
  process.exit(1);
}

const sesion = `terminal-${randomUUID().slice(0, 8)}`;
const terminal = createInterface({ input: stdin, output: stdout });
let ultimaCategoria = 'otro';
let transferida = false;
let mensajes = 0;

async function enviar(ruta, cuerpo) {
  const respuesta = await fetch(`${N8N}/webhook/${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (!respuesta.ok) throw new Error(`n8n respondió ${respuesta.status}: ${await respuesta.text()}`);
  return respuesta.json();
}

console.log(`\nChat con ${NOMBRES[sector]} · sesión ${sesion}`);
console.log('Escribe "salir" para terminar.\n');

for (;;) {
  const mensaje = (await terminal.question('Tú: ')).trim();
  if (!mensaje) continue;
  if (mensaje.toLowerCase() === 'salir') break;
  mensajes++;
  try {
    const { respuesta, categoria, transferir } = await enviar(`${sector}/chat`, { sesion, mensaje });
    ultimaCategoria = categoria;
    transferida ||= transferir;
    console.log(`\nAgente [${categoria}]: ${respuesta}${transferir ? '\n  → (transferido a una persona)' : ''}\n`);
  } catch (error) {
    console.error(`\n${error.message}\n`);
  }
}

terminal.close();
if (mensajes > 0) {
  await enviar('conversaciones/cierre', {
    sector, canal: 'web', contacto: '3005550000', categoria: ultimaCategoria,
    resultado: transferida ? 'transferido' : 'resuelto', resumen: 'Conversación de prueba desde la terminal', mensajes,
  }).catch((e) => console.error(`No se pudo registrar el cierre: ${e.message}`));
  console.log('Conversación registrada en el panel.');
}
