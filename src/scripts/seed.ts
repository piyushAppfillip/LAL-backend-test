/* ***** Starting data for an empty database (roles, interests, languages, prompts). *****
 * Safe to run on every start: rows that already exist are left alone. Used by the Render test server. */
import 'module-alias/register';
import 'reflect-metadata';
import dotenv from 'dotenv';
dotenv.config();

import { AppDataSource } from '@/config/data-source';

const ROLES = [[1, 'ADMIN'], [2, 'USER']];
const INTERESTS = [
  ['20622b00-e3eb-4683-922b-d2b77f5302a2', 'travel'],
  ['34cd3345-2065-4b68-bbe2-081a045a5246', 'music'],
  ['a978cb33-060f-4ec6-95cb-24c4a31b22a4', 'coffee'],
];
const LANGUAGES = [
  ['9ec82dc3-2af5-4e79-a55c-d51dca163d76', 'english'],
  ['b2e77f96-42cb-4c1e-818c-15f5c8a55601', 'arabic'],
];
const PROMPTS = [
  ['8dfb9751-e0d4-48fa-af39-5ba6deb14210', 'My ideal Sunday includes...', 'Mon dimanche idéal comprend...', 'Mi domingo ideal incluye...', 'يومي المثالي يوم الأحد يشمل...'],
  ['92798958-47e4-4258-8dfd-02a59e55bfac', 'I’m looking for someone who...', 'Je cherche quelqu’un qui...', 'Busco a alguien que...', 'أبحث عن شخص...'],
  ['b32783e9-4077-4a81-b626-5f0ee626cc82', 'The key to my heart is...', 'La clé de mon cœur est...', 'La clave de mi corazón es...', 'مفتاح قلبي هو...'],
];

(async () => {
  await AppDataSource.initialize(); /* ***** creates the tables on a new database (synchronize) ***** */
  const q = (sql: string, p: unknown[]) => AppDataSource.query(sql, p);
  for (const r of ROLES) await q('INSERT INTO roles (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING', r);
  for (const r of INTERESTS) await q('INSERT INTO interests (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING', r);
  for (const r of LANGUAGES) await q('INSERT INTO languages (id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING', r);
  for (const r of PROMPTS)
    await q('INSERT INTO prompts (id, question_en, question_fr, question_es, question_ar) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING', r);
  await AppDataSource.destroy();
  console.log('🌱 Seed done');
})().catch((e) => {
  console.error('Seed failed', e);
  process.exit(1);
});
