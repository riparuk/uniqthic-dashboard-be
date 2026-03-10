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

export namespace ProductModel {
	export const ProductInputCreate = t.Object({
		catalogId: t.String({ minLength: 1 }),
		note: t.Optional(t.Nullable(t.String()))
	})
	export type ProductInputCreate = typeof ProductInputCreate.static

	export const ProductStatusUpdate = t.Object({
		status: ProductStatusEnum,
		note: t.Optional(t.Nullable(t.String()))
	})
	export type ProductStatusUpdate = typeof ProductStatusUpdate.static

	export const ProductStatusLogResponse = t.Object({
		id: t.String(),
		productId: t.String(),
		status: ProductStatusEnum,
		note: t.Nullable(t.String()),
		createdAt: t.Date()
	})
	export type ProductStatusLogResponse =
		typeof ProductStatusLogResponse.static

	export const ProductOwnershipInfo = t.Object({
		id: t.String(),
		userId: t.String(),
		claimedAt: t.Date()
	})
	export type ProductOwnershipInfo = typeof ProductOwnershipInfo.static

	export const ProductResponse = t.Object({
		id: t.String(),
		code: t.String(),
		catalogId: t.String(),
		status: ProductStatusEnum,
		note: t.Nullable(t.String()),
		createdAt: t.Date(),
		updatedAt: t.Date()
	})
	export type ProductResponse = typeof ProductResponse.static

	export const ProductDetailResponse = t.Object({
		id: t.String(),
		code: t.String(),
		catalogId: t.String(),
		status: ProductStatusEnum,
		note: t.Nullable(t.String()),
		createdAt: t.Date(),
		updatedAt: t.Date(),
		catalog: t.Object({
			id: t.String(),
			name: t.String(),
			category: t.String(),
			designImage: t.Nullable(t.String())
		}),
		statusLogs: t.Array(ProductStatusLogResponse),
		ownership: t.Nullable(ProductOwnershipInfo)
	})
	export type ProductDetailResponse = typeof ProductDetailResponse.static

	export const ProductListResponse = t.Object({
		id: t.String(),
		code: t.String(),
		catalogId: t.String(),
		status: ProductStatusEnum,
		note: t.Nullable(t.String()),
		createdAt: t.Date(),
		updatedAt: t.Date(),
		catalog: t.Object({
			id: t.String(),
			name: t.String(),
			category: t.String(),
			designImage: t.Nullable(t.String())
		})
	})
	export type ProductListResponse = typeof ProductListResponse.static

	export const ProductQuery = t.Object({
		status: t.Optional(ProductStatusEnum),
		catalogId: t.Optional(t.String()),
		search: t.Optional(t.String()),
		page: t.Optional(t.Numeric()),
		limit: t.Optional(t.Numeric()),
		sortBy: t.Optional(
			t.Union([
				t.Literal('createdAt'),
				t.Literal('code'),
				t.Literal('status')
			])
		),
		sortOrder: t.Optional(t.Union([t.Literal('asc'), t.Literal('desc')]))
	})
	export type ProductQuery = typeof ProductQuery.static
}
