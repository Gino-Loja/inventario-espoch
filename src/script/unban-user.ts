import "dotenv/config"
import { eq } from "drizzle-orm"
import { db } from "./db"
import { user } from "../db/schema"

async function main() {
  const targetEmail = process.argv[2] ?? "ginoloja666@hotmail.com"

  if (!targetEmail) {
    console.log("Debes enviar el email. Ejemplo: npm run unban-user -- email@dominio.com")
    process.exit(1)
  }

  console.log(`Desbaneando usuario con email: ${targetEmail}...`)

  try {
    const [updatedUser] = await db
      .update(user)
      .set({
        banned: false,
        banReason: null,
        banExpires: null,
      })
      .where(eq(user.email, targetEmail))
      .returning()

    if (!updatedUser) {
      console.log("No se encontro un usuario con ese email.")
      process.exit(1)
    }

    console.log("Usuario desbaneado exitosamente:", {
      id: updatedUser.id,
      email: updatedUser.email,
      banned: updatedUser.banned,
    })
  } catch (error) {
    console.log("Ocurrio un error al desbanear:", error)
    process.exit(1)
  } finally {
    process.exit(0)
  }
}

main()

