import { pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const catalog = pgTable('catalog', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	description: text('description'),
	category: text('category').notNull(),
	designImage: text('design_image'),
	createdAt: timestamp('created_at').defaultNow().notNull(),
	updatedAt: timestamp('updated_at')
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull()
})
