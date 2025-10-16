import { Children } from "react";

import ClientProviders from "@/components/ClientProviders";
import Breadcrumb from "@/components/Breadcrumb";
import Footer from "@/components/Footer";

export default function GenerateNewLayout({ children }: { children: React.ReactNode }) {
 return (
<ClientProviders>
      <Breadcrumb />
      <main style={{ padding: 16 }}>
      {children}
      </main>
      <Footer />
    </ClientProviders>
  );
}
