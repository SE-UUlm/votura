import {
  Button,
  Container,
  Divider,
  Flex,
  Grid,
  Group,
  Loader,
  Modal,
  Paper,
  Space,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { BallotPaperEncryption } from '@repo/votura-ballot-box';
import { parameter } from '@repo/votura-validators';
import { IconBug, IconSend } from '@tabler/icons-react';
import { PublicKey } from '@votura/votura-crypto/index';
import { useState, type JSX } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { getVoterLocalStorage } from '../../../swr/voterToken.ts';
import { useGetVoterElections } from '../../../swr/voting/useGetVoterElections.ts';
import { useVotingHasNotStarted } from '../../../swr/voting/useVotingHasNotStarted.ts';
import {
  createPlainFilledBallotPaper,
  createVotesFromCheckboxes,
  type CheckboxSelections,
} from '../../../utils/createPlainFilledBallotPaper.ts';
import { HEADER_HEIGHT } from '../../utils.ts';
import { BallotPaperSection } from './BallotPaperSection.tsx';

interface VotingElectionViewRouteParams extends Record<string, string> {
  [parameter.electionId]: string;
}

export const VotingElectionView = (): JSX.Element => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const voterToken = getVoterLocalStorage();
  const params = useParams<VotingElectionViewRouteParams>();
  const [checkboxSelections, setCheckboxSelections] = useState<CheckboxSelections>({});
  const [showInvalidVoteWarning, setShowInvalidVoteWarning] = useState(false);
  const votes = createVotesFromCheckboxes(checkboxSelections);
  const {
    data: voterElections,
    isLoading: isVoterElectionsLoading,
    error: voterElectionsError,
  } = useGetVoterElections({ token: voterToken });

  const selectedElection = voterElections?.find((election) => election.id === params.electionId);
  const votingHasNotStarted = useVotingHasNotStarted(selectedElection?.votingStartAt);

  if (!params.electionId) {
    return <Navigate to={'/votingHome'} />;
  }

  if (voterElectionsError) {
    return (
      <ThemeIcon size="xl" color="red">
        <IconBug style={{ width: '70%', height: '70%' }} />
      </ThemeIcon>
    );
  }

  if (isVoterElectionsLoading || voterElections === undefined) {
    return (
      <Container>
        <Loader color="blue" />
      </Container>
    );
  }

  if (!selectedElection) {
    return <Navigate to={'/votingHome'} replace />;
  }

  const totalVotes = Object.values(votes).reduce(
    (total, sectionVotes) =>
      total + Object.values(sectionVotes ?? {}).reduce((sum, value) => sum + (value ?? 0), 0),
    0,
  );

  const hasInvalidVotes =
    totalVotes > selectedElection.ballotPaper.maxVotes ||
    selectedElection.ballotPaper.ballotPaperSections.some((section) => {
      const sectionVotes = section.candidates.reduce(
        (sum, candidate) => sum + (votes[section.id]?.[candidate.id] ?? 0),
        0,
      );

      const hasInvalidCandidateVotes = section.candidates.some((candidate) => {
        const candidateVotes = votes[section.id]?.[candidate.id] ?? 0;

        const candidateTotalVotes = selectedElection.ballotPaper.ballotPaperSections.reduce(
          (total, currentSection) => total + (votes[currentSection.id]?.[candidate.id] ?? 0),
          0,
        );

        return (
          candidateVotes > section.maxVotesPerCandidate ||
          candidateTotalVotes > selectedElection.ballotPaper.maxVotesPerCandidate
        );
      });

      return sectionVotes > section.maxVotes || hasInvalidCandidateVotes;
    });

  const formatDateTime = (date: string): string =>
    new Date(date).toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleCheckboxChange = (
    sectionId: string,
    candidateId: string,
    index: number,
    checked: boolean,
  ): void => {
    setCheckboxSelections((currentSelections) => {
      const currentCandidateSelections = currentSelections[sectionId]?.[candidateId] ?? [];

      const updatedCandidateSelections = [...currentCandidateSelections];
      updatedCandidateSelections[index] = checked;

      return {
        ...currentSelections,
        [sectionId]: {
          ...currentSelections[sectionId],
          [candidateId]: updatedCandidateSelections,
        },
      };
    });
  };

  const handleSubmitVote = (): void => {
    if (selectedElection.allowInvalidVotes && hasInvalidVotes) {
      setShowInvalidVoteWarning(true);
      return;
    }

    submitVote();
  };

  const handleConfirmInvalidVote = (): void => {
    setShowInvalidVoteWarning(false);
    submitVote();
  };
  const submitVote = (): void => {
    const { primeP, primeQ, generator, pubKey } = selectedElection;

    if (
      primeP === undefined ||
      primeQ === undefined ||
      generator === undefined ||
      pubKey === undefined
    ) {
      throw new Error('Election encryption key is missing.');
    }

    const plainFilledBallotPaper = createPlainFilledBallotPaper(
      selectedElection.ballotPaper,
      votes,
      selectedElection.allowInvalidVotes && hasInvalidVotes,
    );

    const publicKey = new PublicKey(
      BigInt(primeP),
      BigInt(primeQ),
      BigInt(generator),
      BigInt(pubKey),
    );

    const ballotPaperEncryption = new BallotPaperEncryption(publicKey);

    const [encryptedFilledBallotPaper] =
      ballotPaperEncryption.encryptBallotPaper(plainFilledBallotPaper);

    navigate('/voting/submitVote', {
      state: {
        encryptedFilledBallotPaper,
        electionName: selectedElection.name,
      },
    });
  };

  return (
    <>
      <Modal
        opened={showInvalidVoteWarning}
        onClose={() => setShowInvalidVoteWarning(false)}
        title={t('invalidVotesDetected', 'Invalid votes detected')}
        centered
      >
        <Stack>
          <Text>
            {t(
              'invalidVotesConfirmation',
              'Your ballot contains invalid votes. These votes may not be counted. Do you want to submit your ballot anyway?',
            )}
          </Text>

          <Group justify="flex-end">
            <Button variant="default" onClick={() => setShowInvalidVoteWarning(false)}>
              {t('cancel', 'Cancel')}
            </Button>

            <Button color="orange" onClick={handleConfirmInvalidVote}>
              {t('submitAnyway', 'Submit anyway')}
            </Button>
          </Group>
        </Stack>
      </Modal>
      <Flex direction="column" maw="100%" px="md" flex={1}>
        <Group justify="space-between" h={HEADER_HEIGHT}>
          <Title order={1}>{selectedElection.name}</Title>
          <Stack gap={4} align="flex-end">
            <Button
              variant="outline"
              onClick={handleSubmitVote}
              rightSection={<IconSend size={16} />}
              disabled={votingHasNotStarted}
            >
              {t('submitVote', 'Submit Vote')}
            </Button>
            {Boolean(votingHasNotStarted) && (
              <Text size="xs" c="dimmed">
                {t('votingStartsAt', 'Voting starts on {{date}}.', {
                  date: formatDateTime(selectedElection.votingStartAt),
                })}
              </Text>
            )}
          </Stack>
        </Group>

        <Divider />

        <Space h="md" />

        {/* Election information */}
        <Grid>
          <Grid.Col span={{ base: 12, md: 6 }}>
            <Stack gap="xs">
              <Title order={3}>{t('description', 'Description')}</Title>

              <Text>
                {selectedElection.description ||
                  t(
                    'noDescriptionIsAvailableForThisElection',
                    'No description is available for this election.',
                  )}
              </Text>

              <Title order={3} mt="xs">
                {t('votingPeriod', 'Voting Period')}
              </Title>

              <Text>
                {formatDateTime(selectedElection.votingStartAt)} -{' '}
                {formatDateTime(selectedElection.votingEndAt)}
              </Text>
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <Title order={3}>{t('privateVotes', 'Private Votes')}</Title>

            <Text>{selectedElection.private ? t('Yes', 'Yes') : t('No', 'No')}</Text>

            <Title order={3} mt="xs">
              {t('invalidVotesAllowed', 'Invalid Votes Allowed')}
            </Title>

            <Text>{selectedElection.allowInvalidVotes ? t('Yes', 'Yes') : t('No', 'No')}</Text>
          </Grid.Col>
        </Grid>
        <Space h="md" />
        {selectedElection.allowInvalidVotes &&
          totalVotes > selectedElection.ballotPaper.maxVotes && (
            <Text c="orange" size="xs">
              {t('ballotPaperVoteLimitExceeded', 'The maximum number of votes has been exceeded.')}
            </Text>
          )}

        {/* Ballot Paper */}
        <Paper
          p="md"
          radius="md"
          style={{
            backgroundColor: '#80b9e5',
          }}
        >
          <Grid>
            <Grid.Col span={{ base: 12, md: 7 }}>
              <Stack gap={0}>
                <Title order={3}>{selectedElection.ballotPaper.name}</Title>

                <Text>{selectedElection.ballotPaper.description}</Text>
              </Stack>
            </Grid.Col>

            <Grid.Col span={{ base: 6, md: 2 }}>
              <Text fw={700}> {t('maxVotes', 'Max. Votes')}</Text>
              <Text>
                {totalVotes}/{selectedElection.ballotPaper.maxVotes}
              </Text>
            </Grid.Col>

            <Grid.Col span={{ base: 6, md: 3 }}>
              <Text fw={700}> {t('maxVotesPerCandidate', 'Max. Votes per Candidate')}</Text>
              <Text>{selectedElection.ballotPaper.maxVotesPerCandidate}</Text>
            </Grid.Col>
          </Grid>
          <Space h="md" />
          {/* Ballot Paper Sections */}
          <Stack gap="md">
            {selectedElection.ballotPaper.ballotPaperSections.map((section) => (
              <BallotPaperSection
                key={section.id}
                section={section}
                ballotPaper={selectedElection.ballotPaper}
                votes={votes}
                totalVotes={totalVotes}
                allowInvalidVotes={selectedElection.allowInvalidVotes}
                votingHasNotStarted={votingHasNotStarted}
                checkboxSelections={checkboxSelections}
                onCheckboxChange={handleCheckboxChange}
              />
            ))}
          </Stack>
        </Paper>
      </Flex>
    </>
  );
};
