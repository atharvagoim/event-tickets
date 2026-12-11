import { resetDatabase } from './database.js';

export default async function setup() {
  await resetDatabase();
}
