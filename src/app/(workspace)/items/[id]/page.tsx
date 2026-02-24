import { notFound } from "next/navigation"
import Link from "next/link"
import { getItemById } from "@/data/item-dto"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { IconEdit, IconArrowLeft } from "@tabler/icons-react"
import { PhotoCarousel, DocumentViewer } from "@/components/media"
import { isOk } from "@/lib/result"
import type { ItemStatus } from "@/data/types"

function getStatusBadgeVariant(status: ItemStatus): "default" | "secondary" | "destructive" {
  switch (status) {
    case "Bueno":
      return "default"
    case "Regular":
      return "secondary"
    case "Malo":
      return "destructive"
  }
}

type ItemDetailPageProps = {
  params: Promise<{ id: string }>
}

export default async function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { id } = await params
  const itemId = parseInt(id, 10)

  if (isNaN(itemId)) {
    notFound()
  }

  const result = await getItemById(itemId)

  if (!isOk(result)) {
    notFound()
  }

  const item = result.data

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/items">
            <IconArrowLeft size={16} />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{item.name}</h1>
          <p className="text-muted-foreground font-mono">{item.code}</p>
        </div>
        <Button asChild>
          <Link href={`/items/${item.id}/edit`}>
            <IconEdit size={16} />
            Editar
          </Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Informacion general</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground text-sm">Estado</dt>
                <dd>
                  <Badge variant={getStatusBadgeVariant(item.status)}>
                    {item.status}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Cantidad</dt>
                <dd className="font-medium">{item.quantity}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Marca</dt>
                <dd className="font-medium">{item.brand ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Modelo</dt>
                <dd className="font-medium">{item.model ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Numero de serie</dt>
                <dd className="font-medium">{item.serialNumber ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Fecha de adquisicion</dt>
                <dd className="font-medium">
                  {new Date(item.acquisitionDate).toLocaleDateString("es-EC")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Precio</dt>
                <dd className="font-medium">
                  {item.price ? `$${parseFloat(item.price).toFixed(2)}` : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Acta</dt>
                <dd>
                  <DocumentViewer documentKey={item.acta} label="Acta" />
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ubicacion</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4">
              <div>
                <dt className="text-muted-foreground text-sm">Ubicacion</dt>
                <dd className="font-medium">{item.locationName ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Edificio</dt>
                <dd className="font-medium">{item.building ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Piso</dt>
                <dd className="font-medium">{item.floor ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Area</dt>
                <dd className="font-medium">{item.area ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Detalle</dt>
                <dd className="font-medium">{item.detailLocation ?? "-"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm">Responsable</dt>
                <dd className="font-medium">{item.responsible ?? "-"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Fotos</CardTitle>
          </CardHeader>
          <CardContent>
            <PhotoCarousel photos={item.photos ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
