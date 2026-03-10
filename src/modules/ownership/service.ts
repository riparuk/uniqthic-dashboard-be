// Service handles business logic, decoupled from Elysia controller
import { eq, count, asc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

import { db } from '../../lib/database'
import { PaginatedResult, normalizePagination } from '../../core/pagination'
import { productOwnership } from './schema'
import { product } from '../product/schema'
import { OwnershipModel } from './model'
import { AppError } from '../../core/error'

export abstract class OwnershipService {
	static async claimProduct(
		productCode: string,
		userId: string
	): Promise<OwnershipModel.OwnershipResponse> {
		// Find product by code
		const existingProduct = await db.query.product.findFirst({
			where: eq(product.code, productCode.toUpperCase()),
			with: {
				catalog: {
					columns: {
						id: true,
						name: true,
						category: true,
						designImage: true
					}
				},
				ownership: true
			}
		})

		if (!existingProduct) {
			throw new AppError('Product not found', 'NOT_FOUND')
		}

		// Product must be in 'sold' status to be claimed
		if (existingProduct.status !== 'sold') {
			throw new AppError(
				'Product is not available for claim. Only sold products can be claimed.',
				'BAD_REQUEST'
			)
		}

		// Product must not already be claimed
		if (existingProduct.ownership) {
			throw new AppError('Product has already been claimed', 'CONFLICT')
		}

		const id = nanoid()
		const [row] = await db
			.insert(productOwnership)
			.values({
				id,
				productId: existingProduct.id,
				userId
			})
			.returning()

		return {
			...row,
			product: {
				id: existingProduct.id,
				code: existingProduct.code,
				status: existingProduct.status,
				catalog: existingProduct.catalog
			}
		}
	}

	static async getMyOwnerships(
		userId: string,
		query?: OwnershipModel.OwnershipQuery
	): Promise<PaginatedResult<OwnershipModel.MyOwnershipResponse>> {
		const pagination = normalizePagination(query)

		const where = eq(productOwnership.userId, userId)

		const [data, countResult] = await Promise.all([
			db.query.productOwnership.findMany({
				where,
				limit: pagination.take,
				offset: pagination.skip,
				orderBy: asc(productOwnership.claimedAt),
				with: {
					product: {
						columns: {
							id: true,
							code: true,
							status: true
						},
						with: {
							catalog: {
								columns: {
									id: true,
									name: true,
									category: true,
									designImage: true
								}
							}
						}
					}
				}
			}),
			db.select({ count: count() }).from(productOwnership).where(where)
		])

		return { data, totalItems: countResult[0]?.count ?? 0, pagination }
	}
}
