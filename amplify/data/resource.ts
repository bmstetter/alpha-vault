
import { a, ClientSchema, defineData } from "@aws-amplify/backend";
import { text } from "stream/consumers";



export type Schema = ClientSchema<typeof schema>;

const schema = a.schema({
  QRCode: a.model({
    // Add short-id connection
    text: a.string().required(),
    useCase: a.string(),
      startDate: a.date(),
      endDate: a.date(),
  }).authorization((allow) => [allow.publicApiKey()]),
});



export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "apiKey",
    apiKeyAuthorizationMode: {
      expiresInDays: 30,
    },
  },
});
