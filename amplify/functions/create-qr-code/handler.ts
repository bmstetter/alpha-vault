import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { Schema } from '../../data/resource';
import { env } from '$amplify/env/createQrCodeFunction';

const base36Chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const getBase36 = (length: number): string => {
  let result = '';
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * 36);
    result += base36Chars[randomIndex];
  }
  return result;
};

const MAX_ATTEMPTS = 5;

export const handler: Schema['createQrCode']['functionHandler'] = async (event) => {
  const {
    targetUrl,
    category,
    context,
    access,
    startDate,
    endDate,
    useCase,
  } = event.arguments;

  const identity = (event as any)?.identity ?? {};
  const ownerSub = 
  identity?.sub ??
  identity?.claims?.sub ??
  'unknown-sub';
  const ownerUsername =  // identity?.username ??
  identity?.claims?.[/* 'cognito:username'*/ 'email'] ??
  'unknown';

  
  const TABLE = env.QR_CODE_TABLE_NAME;
  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

  let attempt = 0;
  while (attempt < MAX_ATTEMPTS) {
    const shortId = getBase36(6);
    const now = new Date().toISOString();
    const item = {
      shortId,
      targetUrl,
      status: 'active',
      category,
      context,
      access,
      startDate,
      endDate,
      owner: ownerSub,
      ownerUsername,
      scanCount: 0,
      createdAt: now,
      updatedAt: now,
      useCase,
    };

    try {
      await ddb.send(
        new PutCommand({
          TableName: TABLE,
          Item: item,
          ConditionExpression: 'attribute_not_exists(shortId)',
        })
      );
      return item;
    } catch (e: any) {
      if (e.name === 'ConditionalCheckFailedException') {
        attempt += 1;
        if (attempt >= MAX_ATTEMPTS) {
          throw new Error('Failed to generate unique shortId after multiple attempts');
        }
        // Retry with a new generated id
        continue;
      }
      throw e;
    }
  }

  // Should not reach here
  throw new Error('Unexpected error generating QR code');
};
