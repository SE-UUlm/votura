import {
  Box,
  Button,
  Center,
  Container,
  Group,
  Loader,
  Modal,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import axios from 'axios';
import { type JSX, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { apiRoutes } from '../../../swr/apiRoutes.ts';
import { HEADER_HEIGHT } from '../../utils.ts';
import { LoginHeader } from '../login/LoginHeader.tsx';

type ValidationStatus =
  'loading' | 'valid' | 'invalid' | 'invalidResponse' | 'invalidToken' | 'error';

interface VoteValidationResponse {
  isValid: boolean;
  message?: string;
}

export const VoteValidationView = (): JSX.Element => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isValidating, setIsValidating] = useState(false);
  const [validationModalOpened, setValidationModalOpened] = useState(false);
  const [validationStatus, setValidationStatus] = useState<ValidationStatus>('loading');

  const form = useForm({
    mode: 'uncontrolled',
    initialValues: {
      votingToken: searchParams.get('votingtoken') ?? '',
      cipherText: searchParams.get('ciphertext') ?? '',
    },
    validate: {
      votingToken: (value) => {
        return value ? null : t('invalidVotingToken', 'Invalid voting Token');
      },
      cipherText: (value) => {
        return value ? null : t('invalidCipherText', 'Invalid cipher text');
      },
    },
  });

  const onValidation: Parameters<typeof form.onSubmit>[0] = async (values) => {
    setValidationModalOpened(true);
    setValidationStatus('loading');
    setIsValidating(true);
    try {
      const response = await axios.post<VoteValidationResponse>(
        `${apiRoutes.base}${apiRoutes.voting.validateVote}`,
        {
          cipherText: values.cipherText.trim(),
        },
        {
          headers: {
            // eslint-disable-next-line @typescript-eslint/naming-convention
            Accept: 'application/json',
            // eslint-disable-next-line @typescript-eslint/naming-convention
            Authorization: `Bearer ${values.votingToken.trim()}`,
          },
        },
      );

      if (typeof response.data?.isValid !== 'boolean') {
        setValidationStatus('invalidResponse');
        return;
      }

      setValidationStatus(response.data.isValid ? 'valid' : 'invalid');
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setValidationStatus('invalidToken');
      } else {
        setValidationStatus('error');
      }
    } finally {
      setIsValidating(false);
    }
  };

  const getValidationMessage = (): string => {
    switch (validationStatus) {
      case 'valid':
        return t('voteValidationSucceeded', 'Your vote was validated successfully.');
      case 'invalid':
        return t('voteValidationFailed', 'Your vote could not be validated.');
      case 'invalidResponse':
        return t(
          'invalidVoteValidationResponse',
          'The validation service returned an invalid response.',
        );
      case 'invalidToken':
        return t(
          'theInsertedVotingTokenIsInvalidPleaseTryAgain',
          'The inserted voting token is invalid. Please try again.',
        );
      case 'error':
      case 'loading':
        return t(
          'voteValidationRequestFailed',
          'Could not complete vote validation. Please try again.',
        );
    }
  };

  // The Translation hook didn't work directly in template, so that's the workaround
  const getValidationModalTitle = (): string => {
    return t('voteValidation', 'Vote validation');
  };

  return (
    <Container fluid h={'100vh'}>
      <LoginHeader />
      <Center h={`calc(100vh - ${HEADER_HEIGHT}px)`}>
        <Stack w={400}>
          <Title>Votura</Title>
          <Box component={'form'} onSubmit={form.onSubmit(onValidation)}>
            <Stack>
              <TextInput
                withAsterisk
                label={t('pleaseEnterYourVotingToken', 'Please enter your voting token')}
                placeholder={t('votingTokenSpace', 'Voting token')}
                key={form.key('votingToken')}
                {...form.getInputProps('votingToken')}
              />
              <TextInput
                withAsterisk
                label={t('pleaseEnterYourVoteCipherText', 'Please enter your vote cipher text')}
                placeholder={t('cipherText', 'Cipher text')}
                key={form.key('cipherText')}
                {...form.getInputProps('cipherText')}
              />
              <Button fullWidth type={'submit'} loading={isValidating}>
                {t('checkMyVote', 'Check my Vote')}
              </Button>
              <Button
                variant="subtle"
                fullWidth
                type={'button'}
                onClick={(): void | Promise<void> => navigate('/login')}
              >
                {t('goToLogin', 'Go To Login')}
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Center>

      <Modal
        opened={validationModalOpened}
        onClose={(): void => {
          if (!isValidating) {
            setValidationModalOpened(false);
          }
        }}
        title={getValidationModalTitle()}
        centered
        closeOnClickOutside={!isValidating}
        closeOnEscape={!isValidating}
      >
        <Stack>
          {validationStatus === 'loading' ? (
            <Group>
              <Loader size="sm" />
              <Text>{t('validatingVote', 'Validating your vote...')}</Text>
            </Group>
          ) : (
            <Text c={validationStatus === 'valid' ? 'green' : 'red'}>{getValidationMessage()}</Text>
          )}
          <Button
            variant="subtle"
            onClick={(): void => setValidationModalOpened(false)}
            disabled={isValidating}
          >
            {t('close', 'Close')}
          </Button>
        </Stack>
      </Modal>
    </Container>
  );
};
