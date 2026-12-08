import type { OpenAPIV3 } from 'openapi-types';
import {
  response400,
  response401,
  response406,
  response429,
  responseDefault,
} from '../globals/responses.js';
import { SecuritySchemaName } from '../globals/securitySchemaName.js';
import { Tag } from '../globals/tag.js';

export const validateVotePathObject: OpenAPIV3.PathItemObject = {
  summary: 'Check whether a submitted vote was persisted',
  post: {
    tags: [Tag.voting],
    summary: 'Check whether a submitted vote was persisted',
    description:
      'Checks the validation ciphertext generated from an encrypted ballot paper. The voter token is required for authentication.',
    security: [{ [SecuritySchemaName.voturaVoterAuth]: [] }],
    operationId: 'validateVote',
    requestBody: {
      required: true,
      content: {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        'application/json': {
          schema: {
            type: 'object',
            required: ['cipherText'],
            properties: {
              cipherText: { type: 'string', minLength: 1, maxLength: 64 },
            },
          },
        },
      },
    },
    responses: {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      200: {
        description: 'The result of the vote validation check.',
        content: {
          // eslint-disable-next-line @typescript-eslint/naming-convention
          'application/json': {
            schema: {
              type: 'object',
              required: ['isValid', 'message'],
              properties: {
                isValid: { type: 'boolean' },
                message: { type: 'string' },
              },
            },
          },
        },
      },
      ...response400,
      ...response401,
      ...response406,
      ...response429,
      ...responseDefault,
    },
  },
};
