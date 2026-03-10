// Model defines the data structure and validation for request and response
import { t } from 'elysia'

const ProductStatusEnum = t.UnionEnum([
	'draft',
	'waiting_production',
	'in_production',
	'quality_check',
	'finished',
	'ready_to_sell',
	'sold'
] as const)

export namespace OwnershipModel {
	export const OwnershipClaimInput = t.Object({
		productCode: t.String({ minLength: 3, maxLength: 3 })
	})
	export type OwnershipClaimInput = typeof OwnershipClaimInput.static

	export const OwnershipResponse = t.Object({
		id: t.String(),
		productId: t.String(),
		userId: t.String(),
		claimedAt: t.Date(),
		product: t.Object({
			id: t.String(),
			code: t.String(),
			status: ProductStatusEnum,
			catalog: t.Object({
				id: t.String(),
				name: t.String(),
				category: t.String(),
				designImage: t.Nullable(t.String())
			})
		})
	})
	export type OwnershipResponse = typeof OwnershipResponse.static

	export const MyOwnershipResponse = t.Object({
		id: t.String(),
		productId: t.String(),
		userId: t.String(),
		claimedAt: t.Date(),
		product: t.Object({
			id: t.String(),
			code: t.String(),
			status: ProductStatusEnum,
			catalog: t.Object({
				id: t.String(),
				name: t.String(),
				category: t.String(),
				designImage: t.Nullable(t.String())
			})
		})
	})
	export type MyOwnershipResponse = typeof MyOwnershipResponse.static

	export const OwnershipQuery = t.Object({
		page: t.Optional(t.Numeric()),
		limit: t.Optional(t.Numeric())
	})
	export type OwnershipQuery = typeof OwnershipQuery.static
}
