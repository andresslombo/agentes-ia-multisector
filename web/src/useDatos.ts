import { useEffect, useState } from 'react'
import { obtener } from './api'

interface Resultado<T> {
  clave: string
  datos: T | null
  error: string | null
}

/**
 * Carga una ruta de la API. "Cargando" no se guarda en el estado: se deduce de
 * si el último resultado corresponde a la ruta e intento actuales.
 */
export function useDatos<T>(ruta: string) {
  const [intento, setIntento] = useState(0)
  const [resultado, setResultado] = useState<Resultado<T>>({ clave: '', datos: null, error: null })
  const clave = `${ruta}#${intento}`

  useEffect(() => {
    let vigente = true
    obtener<T>(ruta)
      .then((datos) => vigente && setResultado({ clave, datos, error: null }))
      .catch((e: Error) => vigente && setResultado({ clave, datos: null, error: e.message }))
    return () => {
      vigente = false
    }
  }, [ruta, clave])

  const listo = resultado.clave === clave
  return {
    datos: listo ? resultado.datos : null,
    error: listo ? resultado.error : null,
    cargando: !listo,
    recargar: () => setIntento((i) => i + 1),
  }
}
