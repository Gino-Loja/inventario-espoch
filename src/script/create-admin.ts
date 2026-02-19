import "dotenv/config";

import { db } from "../db/db";
import { auth } from "../lib/auth";

async function main() {
  console.log("🚀 Creando usuario administrador...");

  const result = await db.execute("select 1");
  if (!result.rows || result.rows.length === 0) {
    console.log("❌ No se pudo conectar a la base de datos");
    process.exit(1);
  }

  console.log("✅ Conexión a la base de datos exitosa");

  try {
    const adminEmail = "ginoloja666@hotmail.com";

    const newUser = await auth.api.createUser({
      body: {
        email: adminEmail,
        password: "ginoLoja.!",
        name: "gino",
        role: "admin",
      },
    });

    console.log("✅ Admin creado exitosamente");
  } catch (error) {
    console.log("⚠️ El admin ya existía o hubo un error:", error);
  } finally {
    process.exit(0);
  }
}

main();
