import { db } from '@repo/db';
import type {
  BallotPaper as DBBallotPaper,
  Election as DBElection,
  Voter as DBVoter,
} from '@repo/db/types';
import type { EncryptedFilledBallotPaper } from '@repo/votura-validators';
import { generateValidationCiphertext } from '@votura/votura-crypto/utils';
import type { Selectable } from 'kysely';

/**
 * Persists a filled ballot paper for a given voter.
 * Depending on whether the election is private or not, the voterId is included in the vote or not.
 * Also marks the voter as having voted in the voter register.
 * Expects that the filled ballot paper has been validated and the voter is allowed to vote on the ballot paper.
 * @param voterId The ID of the voter casting the vote
 * @param encryptedFilledBallotPaper The encrypted filled ballot paper to persist
 */
export async function persistVote(
  voterId: Selectable<DBVoter>['id'],
  encryptedFilledBallotPaper: EncryptedFilledBallotPaper,
): Promise<void> {
  const ballotPaperId: Selectable<DBBallotPaper>['id'] = encryptedFilledBallotPaper.ballotPaperId;
  const validationCiphertext = await generateValidationCiphertext(encryptedFilledBallotPaper);

  // find out if election is private or not
  const election = await db
    .selectFrom('election')
    .innerJoin('ballotPaper', 'election.id', 'ballotPaper.electionId')
    .select(['election.private', 'election.id'])
    .where('ballotPaper.id', '=', ballotPaperId)
    .executeTakeFirstOrThrow();

  // store vote and set voter as voted in a transaction to prevent inconsistencies
  await db.transaction().execute(async (trx) => {
    // Insert vote, include voterId only if election is public
    await trx
      .insertInto('vote')
      .values({
        encryptedFilledBallotPaper: encryptedFilledBallotPaper,
        validationCiphertext,
        electionId: election.id,
        voterId: election.private ? null : voterId,
      })
      .executeTakeFirstOrThrow();

    // set voter as voted
    await trx
      .updateTable('voterRegister')
      .set({ voted: true })
      .where('voterId', '=', voterId)
      .where('ballotPaperId', '=', ballotPaperId)
      .executeTakeFirstOrThrow();
  });

  return;
}

/**
 * Checks whether a ballot with the given validation ciphertext was persisted.
 * @param validationCiphertext The ciphertext generated from the encrypted ballot paper
 */
export async function isVotePersisted(validationCiphertext: string): Promise<boolean> {
  const vote = await db
    .selectFrom('vote')
    .select('id')
    .where('validationCiphertext', '=', validationCiphertext)
    .executeTakeFirst();

  return vote !== undefined;
}

/**
 * Gets all filled ballot papers that were cast in the given election.
 * @param electionId The ID of the election
 * @returns The encrypted filled ballot papers of the election
 */
export async function getEncryptedFilledBallotPapers(
  electionId: Selectable<DBElection>['id'],
): Promise<EncryptedFilledBallotPaper[]> {
  const votes = await db
    .selectFrom('vote')
    .select('encryptedFilledBallotPaper')
    .where('electionId', '=', electionId)
    .execute();

  // The filled ballot papers were validated before they were persisted
  return votes.map((vote) => vote.encryptedFilledBallotPaper as EncryptedFilledBallotPaper);
}
