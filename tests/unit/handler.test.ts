import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Amplify env module before importing the handler
vi.mock('$amplify/env/createQrCodeFunction', () => ({
  env: {
    QR_CODE_TABLE_NAME: 'test-table',
  },
}));

// Capture the PutCommand input so we can assert on it
let capturedPutInput: Record<string, any> | null = null;

vi.mock('@aws-sdk/lib-dynamodb', () => {
  return {
    DynamoDBDocumentClient: {
      from: vi.fn(() => ({
        send: vi.fn(async (command: any) => {
          capturedPutInput = command.input;
          return {};
        }),
      })),
    },
    PutCommand: function (input: any) { return { input }; },
  };
});

vi.mock('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: function () { return {}; },
}));

// Import handler AFTER mocks are set up
import { handler } from '../../amplify/functions/create-qr-code/handler';

const makeEvent = (overrides: Record<string, any> = {}) => ({
  arguments: {
    targetUrl: 'https://example.com',
    category: 'test-category',
    context: 'test-context',
    access: 'public',
    startDate: null,
    endDate: null,
    useCase: 'test',
    ...overrides,
  },
  identity: {
    sub: 'user-123',
    claims: { email: 'user@example.com' },
  },
  source: null,
  request: { headers: {} },
  prev: null,
  info: {
    fieldName: 'createQrCode',
    parentTypeName: 'Mutation',
    variables: {},
    selectionSetList: [],
    selectionSetGraphQL: '',
  },
  stash: {},
  env: {},
});

describe('createQrCode Lambda handler', () => {
  beforeEach(() => {
    capturedPutInput = null;
  });

  it('writes targetUrl (not text) to DynamoDB', async () => {
    await handler(makeEvent() as any, {} as any);

    expect(capturedPutInput).not.toBeNull();
    expect(capturedPutInput!.Item).toHaveProperty('targetUrl', 'https://example.com');
    expect(capturedPutInput!.Item).not.toHaveProperty('text');
  });

  it('writes status: "active" to DynamoDB', async () => {
    await handler(makeEvent() as any, {} as any);

    expect(capturedPutInput).not.toBeNull();
    expect(capturedPutInput!.Item).toHaveProperty('status', 'active');
  });

  it('sets createdAt to a valid ISO-8601 timestamp', async () => {
    await handler(makeEvent() as any, {} as any);

    expect(capturedPutInput).not.toBeNull();
    const { createdAt } = capturedPutInput!.Item;
    expect(typeof createdAt).toBe('string');
    expect(new Date(createdAt).toISOString()).toBe(createdAt);
  });

  it('sets updatedAt to a valid ISO-8601 timestamp', async () => {
    await handler(makeEvent() as any, {} as any);

    expect(capturedPutInput).not.toBeNull();
    const { updatedAt } = capturedPutInput!.Item;
    expect(typeof updatedAt).toBe('string');
    expect(new Date(updatedAt).toISOString()).toBe(updatedAt);
  });

  it('sets createdAt and updatedAt to the same value', async () => {
    await handler(makeEvent() as any, {} as any);

    expect(capturedPutInput).not.toBeNull();
    expect(capturedPutInput!.Item.createdAt).toBe(capturedPutInput!.Item.updatedAt);
  });

  it('returns the created item', async () => {
    const result = await handler(makeEvent() as any, {} as any);

    expect(result).toMatchObject({
      targetUrl: 'https://example.com',
      status: 'active',
    });
  });
});
