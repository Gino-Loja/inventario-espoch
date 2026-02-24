import { NextRequest, NextResponse } from "next/server"
import { storageService } from "@/storage"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Debes iniciar sesion para descargar archivos" },
        { status: 401 }
      )
    }

    const { key } = await params
    
    if (!key || key.length < 2) {
      return NextResponse.json(
        { error: "BadRequest", message: "Ruta de archivo invalida" },
        { status: 400 }
      )
    }

    const bucket = key[0]
    const objectKey = key.slice(1).join("/")

    console.log("File request:", { bucket, objectKey, fullKey: key })

    const buffer = await storageService.download(bucket, objectKey)

    const fileName = objectKey.split("/").pop() ?? objectKey
    const contentType = fileName.endsWith(".pdf")
      ? "application/pdf"
      : fileName.endsWith(".png")
        ? "image/png"
        : fileName.endsWith(".webp")
          ? "image/webp"
          : fileName.endsWith(".gif")
            ? "image/gif"
            : fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")
              ? "image/jpeg"
              : "application/octet-stream"

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${fileName}"`,
        "Cache-Control": "private, max-age=3600",
      },
    })
  } catch (error) {
    console.error("Download error:", error)
    return NextResponse.json(
      { error: "InternalServerError", message: "Error al descargar el archivo" },
      { status: 500 }
    )
  }
}
