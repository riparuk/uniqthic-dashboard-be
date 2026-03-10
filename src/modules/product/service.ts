// Service handles business logic, decoupled from Elysia controller
import { and, eq, ilike, count, asc, desc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

import { db } from '../../lib/database'
import { PaginatedResult, normalizePagination } from '../../core/pagination'
import {
	product,
	productStatusLog,
	PRODUCT_STATUS,
	ProductStatus
} from './schema'
import { catalog } from '../catalog/schema'
import { ProductModel } from './model'
import { AppError } from '../../core/error'

const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const CODE_LENGTH = 3

function randomCode(): string {
	let code = ''
	for (let i = 0; i < CODE_LENGTH; i++) {
		code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
	}
	return code
}

export abstract class ProductService {
	private static async generateUniqueCode(): Promise<string> {
		for (let attempt = 0; attempt < 100; attempt++) {
			const code = randomCode()
			const existing = await db.query.product.findFirst({
				where: eq(product.code, code)
			})
			if (!existing) return code
		}
		throw new AppError(
			'Unable to generate unique product code. Code space exhausted.',
			'INTERNAL_ERROR'
		)
	}

	static async getAll(
		query?: ProductModel.ProductQuery
	): Promise<PaginatedResult<ProductModel.ProductListResponse>> {
		const pagination = normalizePagination(query)

		const conditions = []
		if (query?.status) conditions.push(eq(product.status, query.status))
		if (query?.catalogId)
			conditions.push(eq(product.catalogId, query.catalogId))
		if (query?.search)
			conditions.push(ilike(product.code, `%${query.search}%`))

		const where = conditions.length > 0 ? and(...conditions) : undefined

		// Determine sort column and order
		const sortOrder = query?.sortOrder === 'asc' ? asc : desc
		const sortCol =
			query?.sortBy === 'code'
				? product.code
				: query?.sortBy === 'status'
					? product.status
					: product.createdAt

		const [data, countResult] = await Promise.all([
			db.query.product.findMany({
				where,
				limit: pagination.take,
				offset: pagination.skip,
				orderBy: sortOrder(sortCol),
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
			}),
			db.select({ count: count() }).from(product).where(where)
		])

		return { data, totalItems: countResult[0]?.count ?? 0, pagination }
	}

	static async getById(
		id: string
	): Promise<ProductModel.ProductDetailResponse> {
		const row = await db.query.product.findFirst({
			where: eq(product.id, id),
			with: {
				catalog: {
					columns: {
						id: true,
						name: true,
						category: true,
						designImage: true
					}
				},
				statusLogs: {
					orderBy: asc(productStatusLog.createdAt)
				},
				ownership: {
					columns: {
						id: true,
						userId: true,
						claimedAt: true
					}
				}
			}
		})

		if (!row) {
			throw new AppError('Product not found', 'NOT_FOUND')
		}

		return {
			...row,
			ownership: row.ownership ?? null
		}
	}

	static async create(
		data: ProductModel.ProductInputCreate
	): Promise<ProductModel.ProductResponse> {
		// Validate catalog exists
		const existingCatalog = await db.query.catalog.findFirst({
			where: eq(catalog.id, data.catalogId)
		})

		if (!existingCatalog) {
			throw new AppError('Catalog not found', 'NOT_FOUND')
		}

		const code = await this.generateUniqueCode()
		const id = nanoid()

		const [row] = await db
			.insert(product)
			.values({
				id,
				code,
				catalogId: data.catalogId,
				status: 'draft',
				note: data.note ?? null
			})
			.returning()

		// Create initial status log
		await db.insert(productStatusLog).values({
			id: nanoid(),
			productId: id,
			status: 'draft',
			note: 'Product created'
		})

		return row
	}

	static async updateStatus(
		id: string,
		data: ProductModel.ProductStatusUpdate
	): Promise<ProductModel.ProductResponse> {
		const existing = await db.query.product.findFirst({
			where: eq(product.id, id)
		})

		if (!existing) {
			throw new AppError('Product not found', 'NOT_FOUND')
		}

		if (!PRODUCT_STATUS.includes(data.status as ProductStatus)) {
			throw new AppError('Invalid product status', 'BAD_REQUEST')
		}

		const [row] = await db
			.update(product)
			.set({
				status: data.status,
				...(data.note !== undefined && { note: data.note })
			})
			.where(eq(product.id, id))
			.returning()

		// Always log status change
		await db.insert(productStatusLog).values({
			id: nanoid(),
			productId: id,
			status: data.status,
			note: data.note ?? null
		})

		return row
	}
}
