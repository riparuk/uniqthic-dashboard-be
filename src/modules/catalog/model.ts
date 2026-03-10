// Model defines the data structure and validation for request and response
import { t } from 'elysia'

export namespace CatalogModel {
	export const CatalogInputCreate = t.Object({
		name: t.String({ minLength: 1 }),
		description: t.Optional(t.Nullable(t.String())),
		category: t.String({ minLength: 1 }),
		designImage: t.Optional(t.Nullable(t.String()))
	})
	export type CatalogInputCreate = typeof CatalogInputCreate.static

	export const CatalogInputUpdate = t.Object({
		name: t.Optional(t.String({ minLength: 1 })),
		description: t.Optional(t.Nullable(t.String())),
		category: t.Optional(t.String({ minLength: 1 })),
		designImage: t.Optional(t.Nullable(t.String()))
	})
	export type CatalogInputUpdate = typeof CatalogInputUpdate.static

	export const CatalogResponse = t.Object({
		id: t.String(),
		name: t.String(),
		description: t.Nullable(t.String()),
		category: t.String(),
		designImage: t.Nullable(t.String()),
		createdAt: t.Date(),
		updatedAt: t.Date()
	})
	export type CatalogResponse = typeof CatalogResponse.static

	export const CatalogWithCountResponse = t.Object({
		id: t.String(),
		name: t.String(),
		description: t.Nullable(t.String()),
		category: t.String(),
		designImage: t.Nullable(t.String()),
		productCount: t.Number(),
		createdAt: t.Date(),
		updatedAt: t.Date()
	})
	export type CatalogWithCountResponse =
		typeof CatalogWithCountResponse.static

	export const CatalogQuery = t.Object({
		q: t.Optional(t.String()),
		page: t.Optional(t.Numeric()),
		limit: t.Optional(t.Numeric())
	})
	export type CatalogQuery = typeof CatalogQuery.static
}
