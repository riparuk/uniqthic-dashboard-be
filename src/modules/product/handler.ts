import { Elysia, t } from 'elysia'

import { ProductService } from './service'
import { ProductModel } from './model'
import {
	formatResponse,
	FormatResponseSchema
} from '../../core/format-response'
import { buildPaginationMeta } from '../../core/pagination'
import { authMiddleware } from '../../middleware/auth-middleware'

export const productHandler = new Elysia({
	prefix: '/products',
	tags: ['Product']
})
	.use(authMiddleware)

	// GET /products — list with filters, pagination
	.get(
		'/',
		async ({ query, path }) => {
			const { data, totalItems, pagination } =
				await ProductService.getAll(query)
			return formatResponse({
				path,
				data,
				meta: buildPaginationMeta(pagination, totalItems)
			})
		},
		{
			requireAdmin: true,
			query: ProductModel.ProductQuery,
			response: FormatResponseSchema(
				t.Array(ProductModel.ProductListResponse)
			)
		}
	)

	// GET /products/:id — detail with status history and ownership
	.get(
		'/:id',
		async ({ params: { id }, path }) => {
			const data = await ProductService.getById(id)
			return formatResponse({ path, data })
		},
		{
			requireAdmin: true,
			params: t.Object({ id: t.String() }),
			response: FormatResponseSchema(ProductModel.ProductDetailResponse)
		}
	)

	// POST /products — create (auto-generates code, sets status=draft)
	.post(
		'/',
		async ({ body, path }) => {
			const data = await ProductService.create(body)
			return formatResponse({
				path,
				data,
				status: 201,
				message: 'Product created'
			})
		},
		{
			requireAdmin: true,
			body: ProductModel.ProductInputCreate,
			response: FormatResponseSchema(ProductModel.ProductResponse)
		}
	)

	// PATCH /products/:id/status — update product status
	.patch(
		'/:id/status',
		async ({ params: { id }, body, path }) => {
			const data = await ProductService.updateStatus(id, body)
			return formatResponse({
				path,
				data,
				message: 'Product status updated'
			})
		},
		{
			requireAdmin: true,
			params: t.Object({ id: t.String() }),
			body: ProductModel.ProductStatusUpdate,
			response: FormatResponseSchema(ProductModel.ProductResponse)
		}
	)
