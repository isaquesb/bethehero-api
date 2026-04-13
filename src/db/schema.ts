import { pgTable, varchar, char, serial, decimal, timestamp } from 'drizzle-orm/pg-core'

export const ongs = pgTable('bth_ong', {
  id:         varchar('id', { length: 8 }).primaryKey(),
  name:       varchar('name', { length: 255 }).notNull(),
  email:      varchar('email', { length: 255 }).notNull(),
  cellphone:  varchar('cellphone', { length: 15 }).notNull(),
  city:       varchar('city', { length: 50 }).notNull(),
  uf:         char('uf', { length: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
})

export const incidents = pgTable('bth_incident', {
  id:          serial('id').primaryKey(),
  ong_id:      varchar('ong_id', { length: 8 }).notNull().references(() => ongs.id),
  title:       varchar('title', { length: 255 }).notNull(),
  description: varchar('description', { length: 1000 }).notNull(),
  value:       decimal('value', { precision: 15, scale: 2 }).notNull(),
  created_at:  timestamp('created_at').defaultNow().notNull(),
  updated_at:  timestamp('updated_at').defaultNow().notNull(),
})

// Inferred types for service layer
export type Ong = typeof ongs.$inferSelect
export type NewOng = typeof ongs.$inferInsert
export type Incident = typeof incidents.$inferSelect
export type NewIncident = typeof incidents.$inferInsert
