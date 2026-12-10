import { createApi, apiError } from '../worker/api.js';
import { connectPostgres } from '../worker/postgres.js';

const routeParameter = '__spring_route';

export function createVercelHandler({ DB, SPRING_TEST_HASH, clock } = {}) {
  const api = createApi(clock);
  let database = DB;
  return async function fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname === '/api/index') {
      const route = url.searchParams.get(routeParameter) ?? '';
      if (!/^(?:healthz|(?:test\/)?[a-z]+)$/.test(route)) {
        return new Response(null, { status: 404 });
      }
      url.pathname = route === 'healthz' ? '/healthz' : `/api/${route}`;
      url.searchParams.delete(routeParameter);
      request = new Request(url, request);
    }
    try {
      if (!database) {
        if (!process.env.DATABASE_URL) {
          return Response.json({ message: '数据库尚未连接。' }, {
            status: 503,
            headers: { 'Cache-Control': 'no-store' },
          });
        }
        try {
          database = connectPostgres(process.env.DATABASE_URL);
        } catch {
          throw new Error('PostgreSQL connection configuration failed');
        }
      }
      return await api(request, { DB: database, SPRING_TEST_HASH });
    } catch (error) {
      return apiError(error);
    }
  };
}

export default {
  fetch: createVercelHandler({ SPRING_TEST_HASH: process.env.SPRING_TEST_HASH }),
};
