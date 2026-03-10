import { pgTable, text, timestamp, index } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { product } from '../product/schema'
import { user } from '../auth/schema'

export const productOwnership = pgTable(
	'product_ownership',
	{
		id: text('id').primaryKey(),
		productId: text('product_id')
			.notNull()
			.unique()
			.references(() => product.id, { onDelete: 'restrict' }),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		claimedAt: timestamp('claimed_at').defaultNow().notNull()
	},
	(table) => [
		index('ownership_user_idx').on(table.userId),
		index('ownership_product_idx').on(table.productId)
	]
)

export const productOwnershipRelations = relations(
	productOwnership,
	({ one }) => ({
		product: one(product, {
			fields: [productOwnership.productId],
			references: [product.id]
		}),
		user: one(user, {
			fields: [productOwnership.userId],
			references: [user.id]
		})
	})
)
