import { CruceProductos } from './CruceProductos'
import { PageHeader } from '@/components/ui/PageHeader'

export default function CrucePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Cruce de productos" description="Clasifique el reporte de un recaudador contra el catálogo. El archivo se procesa en su equipo y no se guarda en el servidor." />
      <CruceProductos />
    </div>
  )
}
