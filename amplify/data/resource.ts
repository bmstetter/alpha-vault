import { a, ClientSchema, defineData } from "@aws-amplify/backend";
// Import the function resource
import { createQrCodeFunction } from "../functions/create-qr-code/resource";


export type Schema = ClientSchema<typeof schema>;

const schema = a.schema({
  QRCode: a.model({
    shortId: a.string().required(), // backend generated
    targetUrl: a.string().required(),
    category: a.string().required(),
    context: a.string(),
    access: a.string(),
    startDate: a.datetime(),
    endDate: a.datetime(),
    owner: a.string(),
    ownerUsername: a.string(),
    useCase: a.string(),
    scanCount: a.integer(),
    status: a.string().required(),
    createdAt: a.datetime(),
    updatedAt: a.datetime(),
  })
    .identifier(['shortId']) // makes the shortId the UUID
    .authorization((allow) => [
      allow.owner(), // this separates user data and populates an owner field
      allow.groups(["ADMIN", ]).to(["create", "read", "delete", "update"]), // ADMIN can CRUD all data
      allow.groups(["CREATOR",]).to(["create","read","update",]),
      allow.authenticated().to(['read']), // allow non-owners of qrcodes (aka Users) to read them
      allow.guest().to(["read"]),
    ]),

  createQrCode: a
    .mutation()
    .arguments({
      targetUrl: a.string().required(),
      category: a.string().required(),
      context: a.string(),
      access: a.string(),
      startDate: a.datetime(),
      endDate: a.datetime(),
      useCase: a.string(),
    })
    .returns(a.ref("QRCode"))
    // Restrict access to ADMIN group only
    .authorization((allow) => [allow.groups(["CREATOR", "ADMIN"])])
    .handler(a.handler.function(createQrCodeFunction)),

});



export const data = defineData({
  schema,
});