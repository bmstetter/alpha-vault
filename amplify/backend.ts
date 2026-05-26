import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { createQrCodeFunction } from './functions/create-qr-code/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  createQrCodeFunction,
});

const { cfnResources } = backend.data.resources;

for (const table of Object.values(cfnResources.amplifyDynamoDbTables)) {
  table.pointInTimeRecoveryEnabled = true; // allows for data recovery within 35 days
}

const { cfnUserPool} = backend.auth.resources.cfnResources;
  cfnUserPool.policies = {
    passwordPolicy: {
      minimumLength: 8,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: false,
      requireUppercase: true,
    },
  };

// Pass the QRCode table name to the createQrCodeFunction environment
if (backend.data?.resources?.tables?.QRCode?.tableName) {
  backend.createQrCodeFunction.addEnvironment(
    'QR_CODE_TABLE_NAME',
    backend.data.resources.tables.QRCode.tableName
  );
  // Grant the Lambda function write access (includes dynamodb:PutItem) to the QRCode table
  backend.data.resources.tables.QRCode.grantWriteData(
    backend.createQrCodeFunction.resources.lambda
  );
} else {
  console.error('createQrCodeFunction: QRCode table name not found');
}
