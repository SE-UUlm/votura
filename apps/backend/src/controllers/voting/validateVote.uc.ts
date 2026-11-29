import { response400Object } from '@repo/votura-validators';
import type { Request, Response } from 'express';
import { HttpStatusCode } from '../../httpStatusCode.js';
import { isVotePersisted } from '../../services/votes.service.js';

interface ValidateVoteResponse {
  isValid: boolean;
  message: string;
}

export const validateVote = async (
  req: Request,
  res: Response<ValidateVoteResponse | { message: string }>,
): Promise<void> => {
  const body: unknown = req.body;
  const cipherText =
    typeof body === 'object' && body !== null && 'cipherText' in body ? body.cipherText : undefined;

  if (typeof cipherText !== 'string' || cipherText.length === 0 || cipherText.length > 64) {
    res
      .status(HttpStatusCode.badRequest)
      .json(response400Object.parse({ message: 'A valid cipher text is required.' }));
    return;
  }

  const isValid = await isVotePersisted(cipherText);
  res.status(HttpStatusCode.ok).json({
    isValid,
    message: isValid ? 'Your vote was validated successfully.' : 'Your vote could not be found.',
  });
};
