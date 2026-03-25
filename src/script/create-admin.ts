import "dotenv/config";
import { auth } from "./auth";

async function main() {
  console.log("Creando usuario administrador...");

  try {
    const adminEmail = "sonnia.paredes@espoch.edu.ec";

    const newUser = await auth.api.createUser({
      body: {
        email: adminEmail,
        password: "sonnia.2026",
        name: "sonnia",
        role: "admin",
      },
    });

    console.log("Admin creado exitosamente:", newUser);
  } catch (error) {
    console.log("El admin ya existia o hubo un error:", error);
  } finally {
    process.exit(0);
  }
}

main();
