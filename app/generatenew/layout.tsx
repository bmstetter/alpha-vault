"use client";

import Breadcrumb from "@/components/Breadcrumb";
import Footer from "@/components/Footer";
import { useAuth } from "@/components/AuthContext";
import StagingBar from "@/components/StagingBar";
import TopNavBar from "@/components/TopNavBar";

export default function GenerateNewLayout({ children }: { children: React.ReactNode }) {
  const { username, isLoggedIn, isAdmin, signOut } = useAuth();
 return (
<>

<StagingBar stagingVersion={1} path={1} release={1.0} lastBuild="02/06/2026" />

      <TopNavBar
        username={username}
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        onLogout={signOut}
      />

      <Breadcrumb />
      <main style={{ padding: 16 }}>
      {children}
      </main>
      <Footer />
    </>
  );
}
