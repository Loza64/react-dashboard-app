import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import type BaseEntity from '@/sdk/model/entities/BaseEntity'
import { API, server } from '@/test/server'
import Service from './Service'

interface Item extends BaseEntity {
  name: string
}

const service = new Service<Item>({ endpoint: 'items' })

const record = () => {
  const requests: { method: string; url: string; body: unknown }[] = []
  server.use(
    http.all(`${API}/items*`, async ({ request }) => {
      const text = await request.text()
      requests.push({
        method: request.method,
        url: request.url.replace('http://api.test', ''),
        body: text ? JSON.parse(text) : null,
      })
      return request.method === 'DELETE' || request.url.endsWith('/restore')
        ? new HttpResponse(null, { status: 204 })
        : HttpResponse.json({ id: 1, name: 'uno' })
    })
  )
  return requests
}

describe('Service', () => {
  it('lista con parámetros de consulta', async () => {
    const requests = record()

    await service.findAll({ config: { params: { page: 2, search: 'ana' } } })

    expect(requests[0]).toMatchObject({
      method: 'GET',
      url: '/api/items?page=2&search=ana',
    })
  })

  it('obtiene por id', async () => {
    const requests = record()

    const item = await service.findById({ id: 7 })

    expect(requests[0]).toMatchObject({ method: 'GET', url: '/api/items/7' })
    expect(item).toEqual({ id: 1, name: 'uno' })
  })

  it('crea, actualiza y elimina', async () => {
    const requests = record()

    await service.create({ payload: { name: 'nuevo' } })
    await service.update({ id: 7, payload: { name: 'editado' } })
    await service.delete({ id: 7 })

    expect(requests).toEqual([
      { method: 'POST', url: '/api/items', body: { name: 'nuevo' } },
      { method: 'PUT', url: '/api/items/7', body: { name: 'editado' } },
      { method: 'DELETE', url: '/api/items/7', body: null },
    ])
  })

  it('restaura con PATCH a /restore', async () => {
    const requests = record()

    await service.restore({ id: 7 })

    expect(requests[0]).toMatchObject({
      method: 'PATCH',
      url: '/api/items/7/restore',
    })
  })

  it('permite cambiar el endpoint por llamada', async () => {
    const requests = record()

    await service.findBy({ endpoint: 'items/search', path: 'by-name/uno' })

    expect(requests[0]).toMatchObject({
      method: 'GET',
      url: '/api/items/search/by-name/uno',
    })
  })
})
