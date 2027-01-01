const secured = [{ bearer: [] }];
const id = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];
const body = {
  required: true,
  content: { 'application/json': {
    schema: { type: 'object' },
    example: { name: 'Headphones', description: 'Over-ear', category: 'Electronics', price: 1999, stock: 15 }
  } }
};
const op = (summary, extra = {}) => ({ summary, responses: { 200: { description: 'OK' } }, ...extra });

export const spec = {
  openapi: '3.0.3',
  info: { title: 'Product Service', version: '1.0.0' },
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
  paths: {
    '/api/products': {
      get: op('List products', { security: secured }),
      post: op('Create product (Admin)', { security: secured, requestBody: body })
    },
    '/api/products/{id}': {
      get: op('Get product', { security: secured, parameters: id }),
      put: op('Update product (Admin)', { security: secured, parameters: id, requestBody: body }),
      delete: op('Delete product (Admin)', { security: secured, parameters: id })
    }
  }
};
