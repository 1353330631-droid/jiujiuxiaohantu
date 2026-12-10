import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';

const migration = new URL('../drizzle/0000_spring.sql', import.meta.url);
export async function schemaStatements() {
  const source = await readFile(migration, 'utf8');
  return source.replaceAll('`', '"').split('--> statement-breakpoint')
    .map(statement => statement.trim()).filter(Boolean);
}

if (import.meta.main) {
  if (!process.env.DATABASE_URL) {
    console.log('Connect Neon and redeploy to enable player records.');
  } else {
    try {
      const sql = neon(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL);
      const statements = await schemaStatements();
      await sql.transaction(statements.map(statement => sql.query(statement)));
      console.log('Game database is ready.');
    } catch {
      console.error('Could not initialize the game database. Check the Neon integration and its Production environment variables.');
      process.exitCode = 1;
    }
  }
}
