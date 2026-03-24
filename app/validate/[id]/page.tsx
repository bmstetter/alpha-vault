"use client";


import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "@/amplify/data/resource";
import { fetchAuthSession } from "aws-amplify/auth";
// import { record } from "@aws-amplify/analytics"; // v6 modular analytics


const client = generateClient<Schema>();


export default function ValidateQRCode() {
const { id } = useParams() as { id: string };
const router = useRouter();


useEffect(() => {
if (!id) return;
let cancelled = false;


(async () => {
try {
  // temporary addition to test and see if we can fix clicking issue with authorized users
await fetchAuthSession({forceRefresh: true})
// Signed-in read (your app is private)
const res = await client.models.QRCode.get(
{ shortId: id },
{ authMode: "identityPool" }
);
const data = res.data;


if (!data) { router.replace("/notfound"); return; }


const now = Date.now();

if (data.startDate) {
  const start = Date.parse(data.startDate);
  if (Number.isNaN(start)) {
    router.replace("/error");
    return;
  }
  if (now < start) {
    router.replace("/notstarted");
    return;
  }
}

if (data.endDate) {
  const end = Date.parse(data.endDate);
  if (Number.isNaN(end)) {
    router.replace("/error");
    return;
  }
  if (now > end) {
    router.replace("/expired");
    return;
  }
}


// Record Pinpoint event (non-blocking)
// try {
// await record({
// name: "QRCodeScanned",
// attributes: {
// shortId: data.shortId,
// category: data.category ?? "unknown",
// context: data.context ?? "unknown",
// },
// });
// } catch (e) {
// console.warn("Analytics.record failed (non-blocking):", e);
// }


if (!cancelled) window.location.replace(data.text);
} catch (err) {
console.error("Error validating QR code:", err);
router.replace("/error");
}
})();


return () => { cancelled = true; };
}, [id, router]);


return <div style={{ padding: 20 }}>Validating QR Code…</div>;
}