import { NextRequest, NextResponse } from "next/server"
import { storageService, BUCKETS } from "@/storage"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]
const ALLOWED_DOCUMENT_TYPES = ["application/pdf"]
const MAX_FILE_SIZE = 10 * 1024 * 1024

type UploadResponse = {
  url: string
  key: string
  bucket: string
}

type UploadError = {
  error: string
  message: string
}

function generateKey(fileName: string): string {
  const timestamp = Date.now()
  const randomStr = Math.random().toString(36).substring(2, 8)
  const extension = fileName.split(".").pop() ?? "bin"
  return `${timestamp}-${randomStr}.${extension}`
}

export async function POST(request: NextRequest): Promise<NextResponse<UploadResponse | UploadError>> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Debes iniciar sesion para subir archivos" },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const type = (formData.get("type") as string) || "photo"

    if (!file) {
      return NextResponse.json(
        { error: "BadRequest", message: "No se proporciono ningun archivo" },
        { status: 400 }
      )
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "BadRequest", message: "El archivo excede el tamano maximo de 10MB" },
        { status: 400 }
      )
    }

    const allowedTypes = type === "document" ? ALLOWED_DOCUMENT_TYPES : ALLOWED_IMAGE_TYPES
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "BadRequest", message: `Tipo de archivo no permitido. Tipos permitidos: ${allowedTypes.join(", ")}` },
        { status: 400 }
      )
    }

    const bucket = type === "document" ? BUCKETS.DOCUMENTS : BUCKETS.ITEMS
    const key = generateKey(file.name)

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const config = storageService.getConfig()
    console.log("Storage config:", {
      endpoint: config.endpoint,
      region: config.region,
      useSSL: config.useSSL,
      bucket,
      key,
    })

    await storageService.upload(bucket, key, buffer, {
      contentType: file.type,
    })

    const publicUrl = storageService.getPublicUrl(bucket, key)

    return NextResponse.json({
      url: publicUrl,
      key,
      bucket,
    })
  } catch (error) {
    console.error("Upload error:", error)
    const message = error instanceof Error ? error.message : "Error al subir el archivo"
    return NextResponse.json(
      { error: "InternalServerError", message },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest): Promise<NextResponse<{ success: boolean } | UploadError>> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    })
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized", message: "Debes iniciar sesion para eliminar archivos" },
        { status: 401 }
      )
    }

    const { key, type } = await request.json()

    if (!key) {
      return NextResponse.json(
        { error: "BadRequest", message: "La clave del archivo es requerida" },
        { status: 400 }
      )
    }

    const bucket = type === "document" ? BUCKETS.DOCUMENTS : BUCKETS.ITEMS
    await storageService.delete(bucket, key)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete error:", error)
    return NextResponse.json(
      { error: "InternalServerError", message: "Error al eliminar el archivo" },
      { status: 500 }
    )
  }
}
