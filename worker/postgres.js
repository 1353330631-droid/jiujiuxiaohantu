import { neon } from '@neondatabase/serverless';

// Keep the shared game API compatible with both D1 and PostgreSQL.
export function postgresDatabase(query) {
  return {
    prepare(statement) {
      let position = 0;
      const sql = statement.replace(/\?/g, () => `$${++position}`);
      const bind = (...parameters) => {
        const execute = async () => {
          try {
            return await query(sql, parameters);
          } catch {
            throw new Error('PostgreSQL query failed');
          }
        };
        return {
          first: async () => (await execute()).rows[0] ?? null,
          all: async () => ({ results: (await execute()).rows }),
          run: async () => ({ meta: { changes: (await execute()).rowCount } }),
        };
      };
      return { ...bind(), bind };
    },
  };
}

export function connectPostgres(url) {
  const sql = neon(url, { fullResults: true });
  return postgresDatabase((statement, parameters) => sql.query(statement, parameters));
}
