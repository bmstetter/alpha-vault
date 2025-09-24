import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import type { Handler } from 'aws-cdk-lib/aws-lambda';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { Schema } from '../../data/resource';

const base36Chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const getBase36 = (length: number): string => {
  let result = '';
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * 36);
    result += base36Chars[randomIndex];
  }
  return result;
};

export const handler: Schema['createQrCode']['functionHandler'] = async (event) => {
  const shortId = getBase36(6);
  const {
    text,
    category,
    context,
    access,
    startDate,
    endDate,
  } = event.arguments;

  const owner = (event.identity as any)?.username ?? "unknown";

const now = new Date().toISOString();
  const item = {
    shortId,
    text,
    category,
    context,
    access,
    startDate,
    endDate,
    owner,
    scanCount: 0,
createdAt: now,
  updatedAt: now,

  };

  const TABLE = process.env.QR_TABLE!;
  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

  await ddb.send(
    new PutCommand({
      TableName: TABLE,
      Item: item,
      ConditionExpression: 'attribute_not_exists(shortId)',
    })
  );

  return item;
};
