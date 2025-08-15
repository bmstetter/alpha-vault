import { a, ClientSchema, defineData } from "@aws-amplify/backend";

export type Schema = ClientSchema<typeof schema>;


const schema = a.schema({
  QRCode: a.model({
    shortId: a.string().required(),
    text: a.string().required(),
    category: a.string().required(),
    context: a.string(),
    startDate: a.datetime().required(), 
    endDate: a.datetime().required(),
    owner: a.string(),
  })
    .identifier(['shortId']) // makes the shortId the UUID
    .authorization((allow) => [
      allow.owner(), // this seperates user data and populates an owner field
      allow.groups(["ADMIN"]).to(["create", "read", "update", "delete"]), // ADMIN can CRUD all data
    ]),
});
// IMPORTANT: switch default auth mode to userPool
export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",

  },
});