
import type { Schema } from "@/amplify/data/resource";

type Props = {
  QRCodes: Schema["QRCode"]["type"][];
};

export default function QRCodeHistory({ QRCodes }: Props) {
  return (

    <ul className="qr-history">
      {QRCodes.map((qr) => (
        <li key={qr.id} className="qr-card">
          <strong>{qr.text}</strong>
          {qr.startDate && <p>Start: {new Date(qr.startDate).toLocaleDateString()}</p>}
          {qr.endDate && <p>Expires: {new Date(qr.endDate).toLocaleDateString()}</p>}
          {qr.useCase && <p>Use Case: {qr.useCase}</p>}
        </li>
      ))}
    </ul>
  );
}
