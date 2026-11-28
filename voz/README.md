# Agente de voz: confirmación de citas

Paula llama a cada paciente con cita al día siguiente, confirma su asistencia y, si no puede ir, le ofrece otra hora o cancela. Usa [Retell AI](https://www.retellai.com/) para la voz y n8n para las funciones.

```mermaid
sequenceDiagram
    participant C as n8n · Campaña (5 p. m.)
    participant API as API de negocio
    participant R as Retell
    participant P as Paciente
    participant F as n8n · Funciones de voz
    C->>API: GET /clinica/citas/por-confirmar?fecha=mañana
    API-->>C: citas programadas
    C->>R: create-phone-call con nombre, fecha, hora, cita_id
    R->>P: Llamada
    P->>R: "No puedo ir, ¿el jueves?"
    R->>F: consultar_disponibilidad / reprogramar_cita
    F->>API: GET disponibilidad · PATCH cita
    API-->>F: resultado
    F-->>R: resultado (incluidos errores)
    R->>P: "Listo, quedó para el jueves a las 10"
```

## Retell es de pago

Retell da créditos de prueba al registrarse, pero cada llamada consume minutos. Por eso el flujo de campaña viene **inactivo** y las funciones se pueden probar sin Retell, enviando a mano lo mismo que mandaría la llamada:

```bash
curl -X POST http://localhost:5678/webhook/voz/clinica \
  -H "x-retell-secret: $RETELL_SECRET" -H "Content-Type: application/json" \
  -d '{"name":"buscar_citas","args":{"documento":"52000000"}}'
```

## Configurarlo en Retell

1. Crea un agente con *Single Prompt* y pega [`prompt-confirmacion.md`](prompt-confirmacion.md).
2. En **Functions**, agrega cada función de [`funciones-retell.json`](funciones-retell.json) como *Custom Function*, con la URL pública de tu n8n (`/webhook/voz/clinica`) y la cabecera `x-retell-secret`.
3. Agrega las funciones de sistema `end_call` y `transfer_call`.
4. Pon en el `.env` `RETELL_API_KEY`, `RETELL_AGENT_ID` y `RETELL_FROM_NUMBER`, y activa el flujo *Voz Clínica Santa Aurora (campaña de confirmación)*.

Para que Retell llegue a tu n8n local necesitas exponerlo a internet, por ejemplo con un túnel de Cloudflare (`cloudflared tunnel --url http://localhost:5678`), que es gratuito.
