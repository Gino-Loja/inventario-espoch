import {
  pgTable,
  text,
  timestamp,
  bigint,
} from "drizzle-orm/pg-core";

export const location = pgTable("location", {
  id: bigint("id", { mode: "number" })
    .primaryKey()
    .generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  code: text("code").unique(),
  description: text("description"),
  building: text("building"),
  floor: text("floor"),
  area: text("area"),
  responsible: text("responsible"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
