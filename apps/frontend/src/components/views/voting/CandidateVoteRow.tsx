import { Checkbox, Group, Text } from '@mantine/core';
import type { SelectableVotingElection } from '@repo/votura-validators';
import type { JSX } from 'react';
import { useTranslation } from 'react-i18next';
import type { Votes } from '../../../utils/createPlainFilledBallotPaper.ts';

type BallotPaper = SelectableVotingElection['ballotPaper'];
type BallotPaperSection = BallotPaper['ballotPaperSections'][number];
type Candidate = BallotPaperSection['candidates'][number];

interface CandidateVoteRowProps {
  candidate: Candidate;
  section: BallotPaperSection;
  ballotPaper: BallotPaper;
  votes: Votes;
  sectionVotes: number;
  totalVotes: number;
  votingHasNotStarted: boolean;
  allowInvalidVotes: boolean;
  selectedCheckboxes: boolean[];
  onCheckboxChange: (
    sectionId: string,
    candidateId: string,
    index: number,
    checked: boolean,
  ) => void;
}

export const CandidateVoteRow = ({
  candidate,
  section,
  ballotPaper,
  votes,
  sectionVotes,
  totalVotes,
  votingHasNotStarted,
  allowInvalidVotes,
  selectedCheckboxes,
  onCheckboxChange,
}: CandidateVoteRowProps): JSX.Element => {
  const candidateVotes = votes[section.id]?.[candidate.id] ?? 0;

  const candidateTotalVotes = ballotPaper.ballotPaperSections.reduce(
    (total, currentSection) => total + (votes[currentSection.id]?.[candidate.id] ?? 0),
    0,
  );

  const { t } = useTranslation();

  const isWithinLimits =
    candidateVotes < section.maxVotesPerCandidate &&
    candidateTotalVotes < ballotPaper.maxVotesPerCandidate &&
    sectionVotes < section.maxVotes &&
    totalVotes < ballotPaper.maxVotes;

  const canIncrease = !votingHasNotStarted && (allowInvalidVotes || isWithinLimits);

  const hasExceededCandidateLimits =
    candidateVotes > section.maxVotesPerCandidate ||
    candidateTotalVotes > ballotPaper.maxVotesPerCandidate;

  return (
    <Group gap="md">
      <Group gap="xs">
        {Array.from({ length: section.maxVotesPerCandidate }, (_, index) => {
          const isChecked = selectedCheckboxes[index] ?? false;

          return (
            <Checkbox
              key={index}
              aria-label={`${candidate.title} vote ${index + 1}`}
              checked={isChecked}
              disabled={isChecked ? votingHasNotStarted : !canIncrease}
              onChange={(event) => {
                onCheckboxChange(section.id, candidate.id, index, event.currentTarget.checked);
              }}
            />
          );
        })}
      </Group>
      {allowInvalidVotes && hasExceededCandidateLimits && (
        <Text c="orange" size="xs">
          {t('candidateVoteLimitExceeded', 'The vote limit for this candidate has been exceeded.')}
        </Text>
      )}
      <Text fw={700}>{candidate.title}</Text>
      <Text>{candidate.description}</Text>
    </Group>
  );
};
