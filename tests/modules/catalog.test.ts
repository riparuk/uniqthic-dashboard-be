import { describe, expect, it } from 'bun:test'
import { treaty } from '@elysiajs/eden'
import { app } from '../../src/app'

const tClient = treaty(app)

async function getAdminAuthCookie() {
	const testEmail = `test_admin_catalog_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`
	const res = await (tClient as any).auth.api['sign-up'].email.post({
		email: testEmail,
		password: 'adminpassword123',
		name: 'Admin User',
		role: 'admin'
	})
	return res.response?.headers.get('set-cookie') || ''
}

async function getUserAuthCookie() {
	const testEmail = `test_user_catalog_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`
	const res = await (tClient as any).auth.api['sign-up'].email.post({
		email: testEmail,
		password: 'password123',
		name: 'Regular User'
	})
	return res.response?.headers.get('set-cookie') || ''
}

describe('Catalog Module Tests', () => {
	describe('GET /catalogs', () => {
		it('should return 401 for unauthenticated requests', async () => {
			const { status } = await tClient.api.catalogs.get()
			expect(status).toBe(401)
		})

		it('should return 403 for regular user', async () => {
			const userCookie = await getUserAuthCookie()
			const { status } = await tClient.api.catalogs.get({
				fetch: { headers: { cookie: userCookie } }
			})
			expect(status).toBe(403)
		})

		it('should return catalog list for admin', async () => {
			const adminCookie = await getAdminAuthCookie()
			const { status, error } = await tClient.api.catalogs.get({
				fetch: { headers: { cookie: adminCookie } }
			})
			expect(status).toBe(200)
			expect(error).toBeNull()
		})
	})

	describe('POST /catalogs', () => {
		it('should return 401 for unauthenticated requests', async () => {
			const { status } = await tClient.api.catalogs.post({
				name: 'Test Catalog',
				category: 'Tops'
			})
			expect(status).toBe(401)
		})

		it('should create a catalog when authenticated as admin', async () => {
			const adminCookie = await getAdminAuthCookie()
			const { status, data } = await tClient.api.catalogs.post(
				{
					name: 'Oversize Hoodie V1',
					description: 'Classic oversize hoodie',
					category: 'Tops'
				},
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			expect(status).toBe(200)
			expect(data?.status).toBe(201)
			expect(data?.data).toHaveProperty('id')
			expect(data?.data.name).toBe('Oversize Hoodie V1')
		})
	})

	describe('GET /catalogs/:id', () => {
		it('should return catalog with product count', async () => {
			const adminCookie = await getAdminAuthCookie()

			// Create a catalog first
			const createRes = await tClient.api.catalogs.post(
				{ name: 'Cargo Pants V2', category: 'Bottoms' },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const catalogId = createRes.data?.data.id
			expect(catalogId).toBeDefined()

			const { status, data } = await tClient.api
				.catalogs({ id: catalogId! })
				.get({
					fetch: { headers: { cookie: adminCookie } }
				})
			expect(status).toBe(200)
			expect(data?.data.id).toBe(catalogId)
			expect(typeof data?.data.productCount).toBe('number')
		})
	})

	describe('PATCH /catalogs/:id', () => {
		it('should update a catalog', async () => {
			const adminCookie = await getAdminAuthCookie()

			const createRes = await tClient.api.catalogs.post(
				{ name: 'Old Name', category: 'Tops' },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const catalogId = createRes.data!.data.id

			const { status, data } = await tClient.api
				.catalogs({ id: catalogId })
				.patch(
					{ name: 'New Name' },
					{ fetch: { headers: { cookie: adminCookie } } }
				)

			expect(status).toBe(200)
			expect(data?.data.name).toBe('New Name')
		})
	})

	describe('DELETE /catalogs/:id', () => {
		it('should delete a catalog with no products', async () => {
			const adminCookie = await getAdminAuthCookie()

			const createRes = await tClient.api.catalogs.post(
				{ name: 'To Be Deleted', category: 'Accessories' },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const catalogId = createRes.data!.data.id

			const { status, error } = await tClient.api
				.catalogs({ id: catalogId })
				.delete(undefined, {
					fetch: { headers: { cookie: adminCookie } }
				})

			expect(status).toBe(200)
			expect(error).toBeNull()
		})

		it('should return 404 after deletion', async () => {
			const adminCookie = await getAdminAuthCookie()

			const createRes = await tClient.api.catalogs.post(
				{ name: 'Delete Check', category: 'Tops' },
				{ fetch: { headers: { cookie: adminCookie } } }
			)
			const catalogId = createRes.data!.data.id

			await tClient.api.catalogs({ id: catalogId }).delete(undefined, {
				fetch: { headers: { cookie: adminCookie } }
			})

			const { status } = await tClient.api
				.catalogs({ id: catalogId })
				.get({ fetch: { headers: { cookie: adminCookie } } })

			expect(status).toBe(404)
		})
	})
})
