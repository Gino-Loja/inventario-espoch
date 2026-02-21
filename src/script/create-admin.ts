import "dotenv/config"
import { auth } from "./auth"

async function main() {
  console.log("Creando usuario administrador...")

  try {
    const adminEmail = "ginoloja666@hotmail.com"

    const newUser = await auth.api.createUser({
      body: {
        email: adminEmail,
        password: "ginoLoja.!",
        name: "gino",
        role: "admin",
      },
    })

    console.log("Admin creado exitosamente:", newUser)
  } catch (error) {
    console.log("El admin ya existia o hubo un error:", error)
  } finally {
    process.exit(0)
  }
}

main()
