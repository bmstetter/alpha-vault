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
    
    // fileName: a.string(),          original file name
    // fileUrl: a.string(),           S3 (or storage) URL of the uploaded file
    // fileType: a.string(),          mime-type e.g. "application/pdf"
    // fileSize: a.integer(),             size in bytes (optional)
    
    // Optional: to distinguish type of QR code (URL, file, etc.)
    // type: a.string().required().default("url"),  "url" or "file" or others 
  })
    .identifier(['shortId']) // makes the shortId the UUID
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
