import { useState } from 'react'
import { Conversaciones } from './vistas/Conversaciones'
import { Operacion } from './vistas/Operacion'
import { Resumen } from './vistas/Resumen'

const VISTAS = {
  resumen: { titulo: 'Resumen', Componente: Resumen },
  conversaciones: { titulo: 'Conversaciones', Componente: Conversaciones },
  operacion: { titulo: 'Operación', Componente: Operacion },
} as const

type Vista = keyof typeof VISTAS

export default function App() {
  const [vista, setVista] = useState<Vista>('resumen')
  const { Componente } = VISTAS[vista]

  return (
    <div className="app">
      <header className="cabecera">
        <div>
          <h1>Agentes de IA · Panel</h1>
          <p className="sub">Demostración con datos ficticios: un proveedor de internet, una clínica y un bufete.</p>
        </div>
        <nav className="pestanas" aria-label="Secciones">
          {(Object.keys(VISTAS) as Vista[]).map((v) => (
            <button key={v} className={v === vista ? 'activa' : ''} aria-current={v === vista} onClick={() => setVista(v)}>
              {VISTAS[v].titulo}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <Componente />
      </main>
    </div>
  )
}
