import { a, ClientSchema, defineData } from "@aws-amplify/backend";

export type Schema = ClientSchema<typeof schema>;


const schema = a.schema({
  QRCode: a.model({
    shortId: a.string().required(),
    text: a.string().required(),
    category: a.string().required(),
    context: a.string(),
    access: a.string(),
    startDate: a.datetime(),
    endDate: a.datetime(),
    owner: a.string(),
    scanCount: a.integer(),
  })
    .identifier(['shortId']) // makes the shortId the UUID
    .authorization((allow) => [
      allow.owner(), // this separates user data and populates an owner field
      allow.groups(["ADMIN"]).to(["create", "read", "update", "delete"]), // ADMIN can CRUD all data
      allow.authenticated().to(['read']), // allow non-owners of qrcodes (aka Users) to read them
    ]),
});
// IMPORTANT: switch default auth mode to userPool
export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",

  },
});