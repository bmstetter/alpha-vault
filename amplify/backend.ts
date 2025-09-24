import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { createQrCodeFunction } from './data/create-qr-code/resource';
// import { Policy, PolicyStatement } from "aws-cdk-lib/aws-iam";
// import { CfnApp } from "aws-cdk-lib/aws-pinpoint";
// import { Stack } from "aws-cdk-lib/core";


const backend = defineBackend({
  auth,
  data,
  storage,
  createQrCodeFunction,
 


});

// const analyticsStack = backend.createStack("analytics-stack");

const { cfnResources } = backend.data.resources;

// const pinpoint = new CfnApp(analyticsStack, "Pinpoint", {
//   name: "myPinpointApp",
// });

for (const table of Object.values(cfnResources.amplifyDynamoDbTables)) {
  table.pointInTimeRecoveryEnabled = true; // allows for data recovery within 35 days
}

// const pinpointPolicy = new Policy(analyticsStack, "PinpointPolicy", {
//   policyName: "PinpointPolicy",
//   statements: [
//     new PolicyStatement({
//       actions: ["mobiletargeting:UpdateEndpoint", "mobiletargeting:PutEvents"],
//       resources: [pinpoint.attrArn + "/*"],
//     }),
//   ],
// });

// backend.auth.resources.authenticatedUserIamRole.attachInlinePolicy(pinpointPolicy);
// backend.auth.resources.unauthenticatedUserIamRole.attachInlinePolicy(pinpointPolicy);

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

//   backend.addOutput({
//   analytics: {
//     amazon_pinpoint: {
//       app_id: pinpoint.ref,
//       aws_region: Stack.of(pinpoint).region,
//     }
//   },
// });