import {
  filledBallotPaperDefaultVoteOption,
  type PlainFilledBallotPaper,
  type SelectableVotingElection,
} from '@repo/votura-validators';

export type Votes = Record<string, Record<string, number>>;

export type CheckboxSelections = Record<string, Record<string, boolean[]>>;

export const createVotesFromCheckboxes = (selections: CheckboxSelections): Votes => {
  const votes: Votes = {};

  for (const [sectionId, candidates] of Object.entries(selections)) {
    votes[sectionId] = {};

    for (const [candidateId, checkboxes] of Object.entries(candidates)) {
      votes[sectionId][candidateId] = checkboxes.filter(Boolean).length;
    }
  }

  return votes;
};

const createVote = (
  candidateIds: string[],
  selectedCandidateId?: string,
): Record<string, 0 | 1> => {
  const candidateVotes = Object.fromEntries(
    candidateIds.map((candidateId) => [candidateId, candidateId === selectedCandidateId ? 1 : 0]),
  ) as Record<string, 0 | 1>;

  return {
    ...candidateVotes,
    [filledBallotPaperDefaultVoteOption.noVote]: selectedCandidateId === undefined ? 1 : 0,
    [filledBallotPaperDefaultVoteOption.invalid]: 0,
  };
};

const createInvalidVote = (candidateIds: string[]): Record<string, 0 | 1> => {
  const candidateVotes = Object.fromEntries(candidateIds.map((candidateId) => [candidateId, 0]));

  return {
    ...candidateVotes,
    [filledBallotPaperDefaultVoteOption.noVote]: 0,
    [filledBallotPaperDefaultVoteOption.invalid]: 1,
  };
};

export const createPlainFilledBallotPaper = (
  ballotPaper: SelectableVotingElection['ballotPaper'],
  votes: Votes,
  createInvalidBallot: boolean,
): PlainFilledBallotPaper => {
  const sections: PlainFilledBallotPaper['sections'] = {};

  for (const section of ballotPaper.ballotPaperSections) {
    const sectionVotes: PlainFilledBallotPaper['sections'][string]['votes'] = [];

    const candidateIds = section.candidates.map((candidate) => candidate.id);

    if (createInvalidBallot) {
      for (let i = 0; i < section.maxVotes; i++) {
        sectionVotes.push(createInvalidVote(candidateIds));
      }
    } else {
      for (const candidateId of candidateIds) {
        const candidateVotes = votes[section.id]?.[candidateId] ?? 0;

        for (let i = 0; i < candidateVotes; i++) {
          sectionVotes.push(createVote(candidateIds, candidateId));
        }
      }

      const remainingVotes = section.maxVotes - sectionVotes.length;

      for (let i = 0; i < remainingVotes; i++) {
        sectionVotes.push(createVote(candidateIds));
      }
    }

    sections[section.id] = {
      votes: sectionVotes,
    };
  }

  return {
    ballotPaperId: ballotPaper.id,
    sections,
  };
};
