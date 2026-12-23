'use client'

import { useEffect, useRef } from 'react'
import Chart from 'chart.js/auto'

export type Serie = { nombre: string; datos: number[] }

type Props = {
  titulo: string
  tipo: 'barras' | 'dona'
  etiquetas: string[]
  series: Serie[]
  horizontal?: boolean
  apilada?: boolean
  sufijo?: string
}

export function Grafica({ titulo, tipo, etiquetas, series, horizontal, apilada, sufijo = '' }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let grafica: Chart | undefined
    const dibujar = () => {
      const css = getComputedStyle(document.documentElement)
      const color = (n: string) => css.getPropertyValue(n).trim()
      const colores = [1, 2, 3, 4].map((i) => color(`--serie-${i}`))
      const fondo = color('--campo')
      const texto = color('--text-muted')
      const linea = color('--linea')
      const eje = (conRejilla: boolean) => ({
        stacked: apilada,
        beginAtZero: true,
        grid: { display: conRejilla, color: linea },
        ticks: { color: texto, precision: 0 },
        border: { color: linea },
      })

      grafica?.destroy()
      grafica = new Chart(lienzo.current!, {
        type: tipo === 'dona' ? 'doughnut' : 'bar',
        data: {
          labels: etiquetas,
          datasets: series.map((s, i) => ({
            label: s.nombre,
            data: s.datos,
            backgroundColor: tipo === 'dona' ? colores : colores[i],
            borderColor: fondo,
            borderWidth: tipo === 'dona' || apilada ? 2 : 0,
            borderRadius: tipo === 'dona' ? 0 : 4,
            maxBarThickness: 28,
          })),
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: horizontal ? 'y' : 'x',
          plugins: {
            legend: {
              display: tipo === 'dona' || series.length > 1,
              position: 'bottom',
              labels: { color: texto, boxWidth: 12, boxHeight: 12 },
            },
            tooltip: {
              callbacks: {
                label: (c) => ` ${tipo === 'dona' ? c.label : c.dataset.label}: ${c.formattedValue}${sufijo}`,
              },
            },
          },
          scales: tipo === 'dona' ? {} : { x: eje(!!horizontal), y: eje(!horizontal) },
        },
      })
    }

    dibujar()
    const oscuro = window.matchMedia('(prefers-color-scheme: dark)')
    oscuro.addEventListener('change', dibujar)
    return () => {
      oscuro.removeEventListener('change', dibujar)
      grafica?.destroy()
    }
  }, [tipo, etiquetas, series, horizontal, apilada, sufijo])

  // Las barras horizontales crecen con la cantidad de categorías.
  const alto = horizontal ? Math.max(260, etiquetas.length * (apilada ? 34 : 48) + 90) : 300

  return (
    <section className="rounded-xl border border-line bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold text-fg">{titulo}</h3>
      {etiquetas.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Sin datos para los filtros seleccionados.</p>
      ) : (
        <>
          <div style={{ height: alto }}>
            <canvas ref={lienzo} role="img" aria-label={titulo} />
          </div>
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer text-muted">Ver datos</summary>
            <div className="mt-2 max-h-64 overflow-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th className="py-1 pr-2">Categoría</th>
                    {series.map((s) => (
                      <th key={s.nombre} className="py-1 pr-2 text-right">{s.nombre}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {etiquetas.map((e, i) => (
                    <tr key={e} className="border-b border-line">
                      <td className="py-1 pr-2">{e}</td>
                      {series.map((s) => (
                        <td key={s.nombre} className="py-1 pr-2 text-right tabular-nums">{s.datos[i]}{sufijo}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  )
}
