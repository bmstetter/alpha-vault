import { defineFunction } from '@aws-amplify/backend';

export const createQrCodeFunction = defineFunction({
  // optionally specify a name for the Function (defaults to directory name)
  name: 'createQrCodeFunction',
  // optionally specify a path to your handler (defaults to "./handler.ts")
  entry: './handler.ts',
  // We'll group this function with the "data" resource stack to avoid circular dependencies
  resourceGroupName: 'data'
});