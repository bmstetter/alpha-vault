import { a, ClientSchema, defineData } from "@aws-amplify/backend";

export type Schema = ClientSchema<typeof schema>;


const schema = a.schema({
  QRCode: a.model({
    shortId: a.string().required(),
    text: a.string().required(),
    category: a.string().required(),
    context: a.string(),
    // description: a.string(),
    startDate: a.datetime().required(), 
    endDate: a.datetime().required(),
    owner: a.string(),
    
    // fileName: a.string(),          original file name
    // fileUrl: a.string(),           S3 (or storage) URL of the uploaded file
    // fileType: a.string(),          mime-type e.g. "application/pdf"
    // fileSize: a.integer(),             size in bytes (optional)
    
    // Optional: to distinguish type of QR code (URL, file, etc.)
    // type: a.string().required().default("url"),  "url" or "file" or others 
  })
    .identifier(['shortId']) // makes the shortId the UUID
    .authorization((allow) => [
      allow.owner(), // this seperates user data and populates an owner field
      allow.groups(["USER"]).to(["create", "read", "update", "delete"]), // for testing
      allow.groups(["ADMIN"]).to(["create", "read", "update", "delete"]), // ADMIN can CRUD all data
    ]),
});
// IMPORTANT: switch default auth mode to userPool
export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: "userPool",
    // If you still want an API key for public read-only endpoints,
    // you can keep it as an additional mode (be careful with exposure):
    // apiKeyAuthorizationMode: { expiresInDays: 30 },
  },
});