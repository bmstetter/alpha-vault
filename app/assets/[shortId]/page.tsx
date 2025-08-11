import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { notFound } from "next/navigation";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";

Amplify.configure(outputs);

type Props = {
  params: {
    shortId: string;
  };
};

export default async function AssetPage({ params }: Props) {
  const client = generateClient<Schema>();
  const { data } = await client.models.QRCode.get({ shortId: params.shortId });

  if (!data) return notFound();

  return (
    <main style={{ padding: 32 }}>
      <h1>QR Code Asset</h1>
      <p><strong>ID:</strong> {data.shortId}</p>
      <p><strong>URL:</strong> {data.text}</p>
      <p><strong>Category:</strong> {data.category}</p>
      <p><strong>Start Date:</strong> {data.startDate}</p>
      <p><strong>End Date:</strong> {data.endDate}</p>
      <p><strong>Community:</strong> {data.context}</p>

      <img
        src={`https://api.qrserver.com/v1/create-qr-code/?size=128x128&data=${encodeURIComponent(data.text)}`}
        alt="QR Code"
        width={128}
        height={128}
      />
    </main>
  );
}