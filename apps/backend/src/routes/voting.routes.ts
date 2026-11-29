import { Router } from 'express';
import { castVote } from '../controllers/voting/castVote.uc.js';
import { getElectionsForVoting } from '../controllers/voting/getElectionsForVoting.uc.js';
import { validateVote } from '../controllers/voting/validateVote.uc.js';
import { acceptBodyCheck } from '../middlewares/acceptBodyCheck.js';
import { acceptHeaderCheck } from '../middlewares/acceptHeaderCheck.js';
import { MimeType } from '../middlewares/utils.js';

export const votingRouter: Router = Router();

votingRouter.get(
  '/getElections',
  acceptHeaderCheck(MimeType.applicationJson),
  getElectionsForVoting,
);
votingRouter.post(
  '/castVote',
  acceptHeaderCheck(MimeType.applicationJson),
  acceptBodyCheck(MimeType.applicationJson),
  castVote,
);
votingRouter.post(
  '/validateVote',
  acceptHeaderCheck(MimeType.applicationJson),
  acceptBodyCheck(MimeType.applicationJson),
  validateVote,
);
