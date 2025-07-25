import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";

// Client instance
let client: ReturnType<typeof generateClient<Schema>> | null = null;

export function getAmplifyClient() {
  if (typeof window === "undefined") {
    throw new Error("Amplify client can only be used on the client side");
  }

  if (!client) {
    client = generateClient<Schema>();
  }

  return client;
}

export default getAmplifyClient;