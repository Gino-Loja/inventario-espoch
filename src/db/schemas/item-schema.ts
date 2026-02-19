import { pgTable, text, timestamp, bigint, numeric, pgEnum } from "drizzle-orm/pg-core";

export const itemStatusEnum = pgEnum("item_status", ["Bueno", "Regular", "Malo"]);
export const itemLocationEnum = pgEnum("item_location", ["Campus Norte", "Campus Centro"]);

export const item = pgTable("item", {
  // 🆔 Identificación del bien
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  code: text("code").notNull().unique(), // Código
  oldCode: text("old_code"), // Código antiguo
  name: text("name").notNull(), // Nombre
  serialNumber: text("serial_number"), // Serie
  model: text("model"), // Modelo
  brand: text("brand"), // Marca
  assetType: text("asset_type"), // Tipo de activo

  // 📍 Ubicación
  location: itemLocationEnum("location").notNull(), // Ubicación (Campus Norte / Campus Centro)
  department: text("department"), // Departamento (ubicación exacta)

  // 📊 Estado del bien
  status: itemStatusEnum("status").notNull(), // Estado (Bueno / Regular / Malo)

  // 💰 Información administrativa
  acquisitionDate: timestamp("acquisition_date", { withTimezone: true }).notNull(), // Fecha de adquisición
  price: numeric("price", { precision: 12, scale: 2 }), // Valor del bien (opcional). Skill recommends NUMERIC for money.
  insurancePolicy: text("insurance_policy"), // Póliza de seguro

  // 📸 Evidencia visual
  photos: text("photos").array(), // Fotografías del bien
  acta: text("acta"), // Acta del item (archivo/documento)

  // Metadata
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
