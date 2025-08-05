import { a, ClientSchema, defineData } from "@aws-amplify/backend";

export type Schema = ClientSchema<typeof schema>;


const schema = a.schema({
  QRCode: a.model({
    shortId: a.string().required(),
    text: a.string().required(),
    context: a.string(),
    description: a.string(),
    startDate: a.datetime().required(), 
    endDate: a.datetime().required(), 
  })
    .identifier(['shortId']) // makes the shortId unique
  }).authorization((allow) => [allow.publicApiKey()])

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "apiKey",
    apiKeyAuthorizationMode: {
      expiresInDays: 30,
    },
  },
});
