// Service handles business logic, decoupled from Elysia controller
import { eq, ilike, count, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'

import { db } from '../../lib/database'
import { PaginatedResult, normalizePagination } from '../../core/pagination'
import { catalog } from './schema'
import { product } from '../product/schema'
import { CatalogModel } from './model'
import { AppError } from '../../core/error'

export abstract class CatalogService {
	static async getAll(
		query?: CatalogModel.CatalogQuery
	): Promise<PaginatedResult<CatalogModel.CatalogWithCountResponse>> {
		const pagination = normalizePagination(query)

		const where = query?.q ? ilike(catalog.name, `%${query.q}%`) : undefined

		const [rows, countResult] = await Promise.all([
			db
				.select({
					id: catalog.id,
					name: catalog.name,
					description: catalog.description,
					category: catalog.category,
					designImage: catalog.designImage,
					createdAt: catalog.createdAt,
					updatedAt: catalog.updatedAt,
					productCount: sql<number>`cast(count(${product.id}) as int)`
				})
				.from(catalog)
				.leftJoin(product, eq(product.catalogId, catalog.id))
				.where(where)
				.groupBy(catalog.id)
				.orderBy(sql`${catalog.createdAt} desc`)
				.limit(pagination.take)
				.offset(pagination.skip),
			db.select({ count: count() }).from(catalog).where(where)
		])

		return {
			data: rows,
			totalItems: countResult[0]?.count ?? 0,
			pagination
		}
	}

	static async getById(
		id: string
	): Promise<CatalogModel.CatalogWithCountResponse> {
		const [row] = await db
			.select({
				id: catalog.id,
				name: catalog.name,
				description: catalog.description,
				category: catalog.category,
				designImage: catalog.designImage,
				createdAt: catalog.createdAt,
				updatedAt: catalog.updatedAt,
				productCount: sql<number>`cast(count(${product.id}) as int)`
			})
			.from(catalog)
			.leftJoin(product, eq(product.catalogId, catalog.id))
			.where(eq(catalog.id, id))
			.groupBy(catalog.id)

		if (!row) {
			throw new AppError('Catalog not found', 'NOT_FOUND')
		}

		return row
	}

	static async create(
		data: CatalogModel.CatalogInputCreate
	): Promise<CatalogModel.CatalogResponse> {
		const [row] = await db
			.insert(catalog)
			.values({
				id: nanoid(),
				name: data.name,
				description: data.description ?? null,
				category: data.category,
				designImage: data.designImage ?? null
			})
			.returning()

		return row
	}

	static async update(
		id: string,
		data: CatalogModel.CatalogInputUpdate
	): Promise<CatalogModel.CatalogResponse> {
		const existing = await db.query.catalog.findFirst({
			where: eq(catalog.id, id)
		})

		if (!existing) {
			throw new AppError('Catalog not found', 'NOT_FOUND')
		}

		const [row] = await db
			.update(catalog)
			.set({
				...(data.name !== undefined && { name: data.name }),
				...(data.description !== undefined && {
					description: data.description
				}),
				...(data.category !== undefined && { category: data.category }),
				...(data.designImage !== undefined && {
					designImage: data.designImage
				})
			})
			.where(eq(catalog.id, id))
			.returning()

		return row
	}

	static async delete(id: string): Promise<CatalogModel.CatalogResponse> {
		const existing = await db.query.catalog.findFirst({
			where: eq(catalog.id, id)
		})

		if (!existing) {
			throw new AppError('Catalog not found', 'NOT_FOUND')
		}

		// Prevent delete if products exist
		const [productCount] = await db
			.select({ count: count() })
			.from(product)
			.where(eq(product.catalogId, id))

		if ((productCount?.count ?? 0) > 0) {
			throw new AppError(
				'Cannot delete catalog with existing products',
				'BAD_REQUEST'
			)
		}

		const [row] = await db
			.delete(catalog)
			.where(eq(catalog.id, id))
			.returning()

		return row
	}
}
