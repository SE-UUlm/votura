import type { Kysely } from 'kysely';
import { TableName, VoteColumnName } from '../nameEnums.js';

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function up(db: Kysely<any>): Promise<void> {
  await db.schema
    .alterTable(TableName.vote)
    .addColumn(VoteColumnName.validationCiphertext, 'varchar(64)')
    .execute();

  await db.schema
    .createIndex('vote_validationCiphertext_idx')
    .on(TableName.vote)
    .column(VoteColumnName.validationCiphertext)
    .execute();
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropIndex('vote_validationCiphertext_idx').execute();
  await db.schema
    .alterTable(TableName.vote)
    .dropColumn(VoteColumnName.validationCiphertext)
    .execute();
}
