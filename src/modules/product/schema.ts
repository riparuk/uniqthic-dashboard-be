import { pgTable, text, timestamp, index } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { catalog } from '../catalog/schema'
import { productOwnership } from '../ownership/schema'

export const PRODUCT_STATUS = [
	'draft',
	'waiting_production',
	'in_production',
	'quality_check',
	'finished',
	'ready_to_sell',
	'sold'
] as const

export type ProductStatus = (typeof PRODUCT_STATUS)[number]

export const product = pgTable(
	'product',
	{
		id: text('id').primaryKey(),
		code: text('code').notNull().unique(),
		catalogId: text('catalog_id')
			.notNull()
			.references(() => catalog.id, { onDelete: 'restrict' }),
		status: text('status', { enum: PRODUCT_STATUS })
			.notNull()
			.default('draft'),
		note: text('note'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at')
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull()
	},
	(table) => [
		index('product_catalog_idx').on(table.catalogId),
		index('product_status_idx').on(table.status),
		index('product_code_idx').on(table.code)
	]
)

export const productStatusLog = pgTable(
	'product_status_log',
	{
		id: text('id').primaryKey(),
		productId: text('product_id')
			.notNull()
			.references(() => product.id, { onDelete: 'cascade' }),
		status: text('status', { enum: PRODUCT_STATUS }).notNull(),
		note: text('note'),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(table) => [index('status_log_product_idx').on(table.productId)]
)

export const productRelations = relations(product, ({ one, many }) => ({
	catalog: one(catalog, {
		fields: [product.catalogId],
		references: [catalog.id]
	}),
	statusLogs: many(productStatusLog),
	ownership: one(productOwnership, {
		fields: [product.id],
		references: [productOwnership.productId]
	})
}))

export const productStatusLogRelations = relations(
	productStatusLog,
	({ one }) => ({
		product: one(product, {
			fields: [productStatusLog.productId],
			references: [product.id]
		})
	})
)

export const catalogRelations = relations(catalog, ({ many }) => ({
	products: many(product)
}))
