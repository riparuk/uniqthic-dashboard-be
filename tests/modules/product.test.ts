import { describe, expect, it } from 'bun:test'
import { treaty } from '@elysiajs/eden'
import { app } from '../../src/app'

const tClient = treaty(app)

async function getAdminAuthCookie() {
	const testEmail = `test_admin_product_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`
	const res = await (tClient as any).auth.api['sign-up'].email.post({
		email: testEmail,
		password: 'adminpassword123',
		name: 'Admin User',
		role: 'admin'
	})
	return res.response?.headers.get('set-cookie') || ''
}

async function createTestCatalog(adminCookie: string) {
	const res = await tClient.api.catalogs.post(
		{
			name: `Test Catalog ${Date.now()}`,
			category: 'Tops'
		},
		{ fetch: { headers: { cookie: adminCookie } } }
	)
	return res.data!.data.id
}

describe('Product Module Tests', () => {
	describe('GET /products', () => {
		it('should return 401 for unauthenticated requests', async () => {
			const { status } = await tClient.api.products.get()
			expect(status).toBe(401)
		})

		it('should return product list for admin', async () => {
			const adminCookie = await getAdminAuthCookie()
			const { status, error } = await tClient.api.products.get({
				fetch: { headers: { cookie: adminCookie } }
			})
			expect(status).toBe(200)
			expect(error).toBeNull()
		})
	})

	describe('POST /products', () => {
		it('should return 401 for unauthenticated requests', async () => {
			const { status } = await tClient.api.products.post({
				catalogId: 'some-id'
			})
			expect(status).toBe(401)
		})

		it('should return 404 if catalog does not exist', async () => {
			const adminCookie = await getAdminAuthCookie()
			const { status } = await tClient.api.products.post(
				{ catalogId: 'nonexistent-catalog' },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			expect(status).toBe(404)
		})

		it('should create a product with auto-generated code and draft status', async () => {
			const adminCookie = await getAdminAuthCookie()
			const catalogId = await createTestCatalog(adminCookie)

			const { status, data } = await tClient.api.products.post(
				{ catalogId },
				{ fetch: { headers: { cookie: adminCookie } } }
			)

			expect(status).toBe(200)
			expect(data?.status).toBe(201)
			expect(data?.data).toHaveProperty('id')
			expect(data?.data).toHaveProperty('code')
			expect(data?.data.code).toHaveLength(3)
			expect(data?.data.status).toBe('draft')
		})

		it('should generate unique codes for multiple products from same catalog', async () => {
			const adminCookie = await getAdminAuthCookie()
			const catalogId = await createTestCatalog(adminCookie)

			const [res1, res2] = await Promise.all([
				tClient.api.products.post(
					{ catalogId },
					{ fetch: { headers: { cookie: adminCookie } } }
				),
				tClient.api.products.post(
					{ catalogId },
					{ fetch: { headers: { cookie: adminCookie } } }
				)
			])

			expect(res1.data?.data.code).not.toBe(res2.data?.data.code)
		})
	})

	describe('GET /products/:id', () => {
		it('should return product detail with statusLogs and catalog', async () => {
			const adminCookie = await getAdminAuthCookie()
			const catalogId = await createTestCatalog(adminCookie)

			const createRes = await tClient.api.products.post(
				{ catalogId },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const productId = createRes.data!.data.id

			const { status, data } = await tClient.api
				.products({ id: productId })
				.get({
					fetch: { headers: { cookie: adminCookie } }
				})

			expect(status).toBe(200)
			expect(data?.data.id).toBe(productId)
			expect(Array.isArray(data?.data.statusLogs)).toBe(true)
			expect(data?.data.statusLogs.length).toBeGreaterThanOrEqual(1)
			expect(data?.data.statusLogs[0]?.status).toBe('draft')
			expect(data?.data.catalog).toBeDefined()
		})
	})

	describe('PATCH /products/:id/status', () => {
		it('should update product status and create a status log', async () => {
			const adminCookie = await getAdminAuthCookie()
			const catalogId = await createTestCatalog(adminCookie)

			const createRes = await tClient.api.products.post(
				{ catalogId },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const productId = createRes.data!.data.id

			// Update status to in_production
			const { status, data } = await (tClient.api as any)
				.products({ id: productId })
				.status.patch(
					{ status: 'in_production', note: 'Production started' },
					{ fetch: { headers: { cookie: adminCookie } } }
				)

			expect(status).toBe(200)
			expect(data?.data.status).toBe('in_production')

			// Verify status log was created
			const detailRes = await tClient.api
				.products({ id: productId })
				.get({
					fetch: { headers: { cookie: adminCookie } }
				})
			expect(
				detailRes.data?.data.statusLogs.length
			).toBeGreaterThanOrEqual(2)
		})
	})

	describe('GET /products with filters', () => {
		it('should filter products by status', async () => {
			const adminCookie = await getAdminAuthCookie()
			const { status } = await tClient.api.products.get({
				query: { status: 'draft' },
				fetch: { headers: { cookie: adminCookie } }
			})
			expect(status).toBe(200)
		})

		it('should search products by code', async () => {
			const adminCookie = await getAdminAuthCookie()
			const catalogId = await createTestCatalog(adminCookie)

			const createRes = await tClient.api.products.post(
				{ catalogId },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const productCode = createRes.data!.data.code

			const { status, data } = await tClient.api.products.get({
				query: { search: productCode },
				fetch: { headers: { cookie: adminCookie } }
			})
			expect(status).toBe(200)
			expect(data?.data.length).toBeGreaterThanOrEqual(1)
			expect(data?.data[0]?.code).toBe(productCode)
		})
	})
})
