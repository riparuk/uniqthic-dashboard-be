import { Elysia, t } from 'elysia'

import { CatalogService } from './service'
import { CatalogModel } from './model'
import {
	formatResponse,
	FormatResponseSchema
} from '../../core/format-response'
import { buildPaginationMeta } from '../../core/pagination'
import { authMiddleware } from '../../middleware/auth-middleware'

export const catalogHandler = new Elysia({
	prefix: '/catalogs',
	tags: ['Catalog']
})
	.use(authMiddleware)

	// GET /catalogs — list with pagination
	.get(
		'/',
		async ({ query, path }) => {
			const { data, totalItems, pagination } =
				await CatalogService.getAll(query)
			return formatResponse({
				path,
				data,
				meta: buildPaginationMeta(pagination, totalItems)
			})
		},
		{
			requireAdmin: true,
			query: CatalogModel.CatalogQuery,
			response: FormatResponseSchema(
				t.Array(CatalogModel.CatalogWithCountResponse)
			)
		}
	)

	// GET /catalogs/:id — single catalog
	.get(
		'/:id',
		async ({ params: { id }, path }) => {
			const data = await CatalogService.getById(id)
			return formatResponse({ path, data })
		},
		{
			requireAdmin: true,
			params: t.Object({ id: t.String() }),
			response: FormatResponseSchema(
				CatalogModel.CatalogWithCountResponse
			)
		}
	)

	// POST /catalogs — create
	.post(
		'/',
		async ({ body, path }) => {
			const data = await CatalogService.create(body)
			return formatResponse({
				path,
				data,
				status: 201,
				message: 'Catalog created'
			})
		},
		{
			requireAdmin: true,
			body: CatalogModel.CatalogInputCreate,
			response: FormatResponseSchema(CatalogModel.CatalogResponse)
		}
	)

	// PATCH /catalogs/:id — update
	.patch(
		'/:id',
		async ({ params: { id }, body, path }) => {
			const data = await CatalogService.update(id, body)
			return formatResponse({ path, data, message: 'Catalog updated' })
		},
		{
			requireAdmin: true,
			params: t.Object({ id: t.String() }),
			body: CatalogModel.CatalogInputUpdate,
			response: FormatResponseSchema(CatalogModel.CatalogResponse)
		}
	)

	// DELETE /catalogs/:id — delete
	.delete(
		'/:id',
		async ({ params: { id }, path }) => {
			const data = await CatalogService.delete(id)
			return formatResponse({ path, data, message: 'Catalog deleted' })
		},
		{
			requireAdmin: true,
			params: t.Object({ id: t.String() }),
			response: FormatResponseSchema(CatalogModel.CatalogResponse)
		}
	)
