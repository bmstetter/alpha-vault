
import { a, ClientSchema, defineData } from "@aws-amplify/backend";

export type Schema = ClientSchema<typeof schema>;

const schema = a.schema({
  QRCode: a.model({
    text: a.string().required(),
    imageUrl: a.string(),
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
