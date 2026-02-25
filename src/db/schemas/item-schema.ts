import {
  pgTable,
  text,
  timestamp,
  bigint,
  numeric,
  pgEnum,
  index,
  integer,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { location } from "./location-schema";

export const itemStatusEnum = pgEnum("item_status", ["Bueno", "Regular", "Malo"]);

export const item = pgTable(
  "item",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    code: text("code").notNull().unique(),
    oldCode: text("old_code"),
    name: text("name").notNull(),
    serialNumber: text("serial_number"),
    model: text("model"),
    brand: text("brand"),
    assetType: text("asset_type"),

    locationId: bigint("location_id", { mode: "number" }).references(
      () => location.id,
      { onDelete: "set null" }
    ),
    categoryId: bigint("category_id", { mode: "number" }),
    detailLocation: text("detail_location"),
    building: text("building"),
    floor: text("floor"),
    area: text("area"),
    responsible: text("responsible"),

    status: itemStatusEnum("status").notNull(),
    quantity: integer("quantity").notNull().default(1),

    acquisitionDate: timestamp("acquisition_date", { withTimezone: true }).notNull(),
    price: numeric("price", { precision: 12, scale: 2 }),
    insurancePolicy: text("insurance_policy"),

    photos: text("photos").array(),
    acta: text("acta"),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("item_location_id_idx").on(table.locationId),
    index("item_category_id_idx").on(table.categoryId)
  ]
);

export const itemRelations = relations(item, ({ one }) => ({
  location: one(location, {
    fields: [item.locationId],
    references: [location.id],
  }),
}));

export const locationRelations = relations(location, ({ many }) => ({
  items: many(item),
}));
