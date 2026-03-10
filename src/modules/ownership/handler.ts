import { Elysia, t } from 'elysia'

import { OwnershipService } from './service'
import { OwnershipModel } from './model'
import {
	formatResponse,
	FormatResponseSchema
} from '../../core/format-response'
import { buildPaginationMeta } from '../../core/pagination'
import { authMiddleware } from '../../middleware/auth-middleware'

export const ownershipHandler = new Elysia({
	prefix: '/ownerships',
	tags: ['Ownership']
})
	.use(authMiddleware)

	// POST /ownerships/claim — customer claims a product by code
	.post(
		'/claim',
		async ({ body, path, user }) => {
			const data = await OwnershipService.claimProduct(
				body.productCode,
				user.id
			)
			return formatResponse({
				path,
				data,
				status: 201,
				message: 'Product claimed successfully'
			})
		},
		{
			requireAuth: true,
			body: OwnershipModel.OwnershipClaimInput,
			response: FormatResponseSchema(OwnershipModel.OwnershipResponse)
		}
	)

	// GET /ownerships/my — list all products owned by the authenticated customer
	.get(
		'/my',
		async ({ query, path, user }) => {
			const { data, totalItems, pagination } =
				await OwnershipService.getMyOwnerships(user.id, query)
			return formatResponse({
				path,
				data,
				meta: buildPaginationMeta(pagination, totalItems)
			})
		},
		{
			requireAuth: true,
			query: OwnershipModel.OwnershipQuery,
			response: FormatResponseSchema(
				t.Array(OwnershipModel.MyOwnershipResponse)
			)
		}
	)
