import { describe, expect, it } from 'bun:test'
import { treaty } from '@elysiajs/eden'
import { app } from '../../src/app'

const tClient = treaty(app)

async function getAdminAuthCookie() {
	const testEmail = `test_admin_ownership_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`
	const res = await (tClient as any).auth.api['sign-up'].email.post({
		email: testEmail,
		password: 'adminpassword123',
		name: 'Admin User',
		role: 'admin'
	})
	return res.response?.headers.get('set-cookie') || ''
}

async function getUserAuthCookie() {
	const testEmail = `test_user_ownership_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`
	const res = await (tClient as any).auth.api['sign-up'].email.post({
		email: testEmail,
		password: 'password123',
		name: 'Customer User'
	})
	return res.response?.headers.get('set-cookie') || ''
}

async function createProductWithStatus(
	adminCookie: string,
	targetStatus: string
): Promise<string> {
	// 1. Create catalog
	const catalogRes = await tClient.api.catalogs.post(
		{ name: `Catalog ${Date.now()}`, category: 'Tops' },
		{ fetch: { headers: { cookie: adminCookie } } }
	)
	const catalogId = catalogRes.data!.data.id

	// 2. Create product
	const productRes = await tClient.api.products.post(
		{ catalogId },
		{ fetch: { headers: { cookie: adminCookie } } }
	)
	const productCode = productRes.data!.data.code
	const productId = productRes.data!.data.id

	// 3. Update to target status if not draft
	if (targetStatus !== 'draft') {
		await (tClient.api as any)
			.products({ id: productId })
			.status.patch(
				{ status: targetStatus },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
	}

	return productCode
}

describe('Ownership Module Tests', () => {
	describe('GET /ownerships/my', () => {
		it('should return 401 for unauthenticated requests', async () => {
			const { status } = await (tClient.api.ownerships as any).my.get()
			expect(status).toBe(401)
		})

		it('should return empty list for new customer', async () => {
			const userCookie = await getUserAuthCookie()
			const { status, data } = await (
				tClient.api.ownerships as any
			).my.get({
				fetch: { headers: { cookie: userCookie } }
			})
			expect(status).toBe(200)
			expect(data?.data).toEqual([])
		})
	})

	describe('POST /ownerships/claim', () => {
		it('should return 401 for unauthenticated request', async () => {
			const { status } = await (tClient.api.ownerships as any).claim.post(
				{
					productCode: 'ABC'
				}
			)
			expect(status).toBe(401)
		})

		it('should return 404 for non-existent product code', async () => {
			const userCookie = await getUserAuthCookie()
			const { status } = await (tClient.api.ownerships as any).claim.post(
				{ productCode: 'ZZZ' },
				{ fetch: { headers: { cookie: userCookie } } }
			)
			expect(status).toBe(404)
		})

		it('should reject claim if product is not sold', async () => {
			const adminCookie = await getAdminAuthCookie()
			const userCookie = await getUserAuthCookie()

			const productCode = await createProductWithStatus(
				adminCookie,
				'draft'
			)

			const { status } = await (tClient.api.ownerships as any).claim.post(
				{ productCode },
				{ fetch: { headers: { cookie: userCookie } } }
			)
			expect(status).toBe(400)
		})

		it('should successfully claim a sold product', async () => {
			const adminCookie = await getAdminAuthCookie()
			const userCookie = await getUserAuthCookie()

			const productCode = await createProductWithStatus(
				adminCookie,
				'sold'
			)

			const { status, data } = await (
				tClient.api.ownerships as any
			).claim.post(
				{ productCode },
				{ fetch: { headers: { cookie: userCookie } } }
			)
			expect(status).toBe(200)
			expect(data?.status).toBe(201)
			expect(data?.data).toHaveProperty('id')
			expect(data?.data.product.code).toBe(productCode)
		})

		it('should reject duplicate claim on already-owned product', async () => {
			const adminCookie = await getAdminAuthCookie()
			const userCookie1 = await getUserAuthCookie()
			const userCookie2 = await getUserAuthCookie()

			const productCode = await createProductWithStatus(
				adminCookie,
				'sold'
			)

			// First claim should succeed
			const { status: status1 } = await (
				tClient.api.ownerships as any
			).claim.post(
				{ productCode },
				{ fetch: { headers: { cookie: userCookie1 } } }
			)
			expect(status1).toBe(200)

			// Second claim (different user) should fail with CONFLICT
			const { status: status2 } = await (
				tClient.api.ownerships as any
			).claim.post(
				{ productCode },
				{ fetch: { headers: { cookie: userCookie2 } } }
			)
			expect(status2).toBe(409)
		})

		it('should show claimed product in my ownerships list', async () => {
			const adminCookie = await getAdminAuthCookie()
			const userCookie = await getUserAuthCookie()

			const productCode = await createProductWithStatus(
				adminCookie,
				'sold'
			)

			await (tClient.api.ownerships as any).claim.post(
				{ productCode },
				{ fetch: { headers: { cookie: userCookie } } }
			)

			const { status, data } = await (
				tClient.api.ownerships as any
			).my.get({
				fetch: { headers: { cookie: userCookie } }
			})

			expect(status).toBe(200)
			expect(data?.data.length).toBeGreaterThanOrEqual(1)
			const owned = data?.data.find(
				(o: { product: { code: string } }) =>
					o.product.code === productCode
			)
			expect(owned).toBeDefined()
		})
	})
})
