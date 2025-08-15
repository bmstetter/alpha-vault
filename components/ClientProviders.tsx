"use client";

import * as React from "react";
import { Amplify } from "aws-amplify";
import outputs from "@/amplify_outputs.json";
import { Authenticator } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import TopNavBar from "@/components/TopNavBar";
import StagingBar from "@/components/StagingBar";
import { fetchAuthSession } from "aws-amplify/auth";

// Configure Amplify exactly once on the client
let configured = false;
if (!configured) {
  Amplify.configure(outputs);
  configured = true;
}

/** Small helpers for custom headers/footers on auth steps */
function BrandHeader({ title }: { title: string }) {
  return (
    <div style={{ textAlign: "center", marginBottom: 12 }}>
      <img
        src="/ericksonlogo.png"
        alt="Erickson Senior Living"
        width={56}
        height={56}
        style={{ display: "inline-block", marginBottom: 6 }}
      />
      <div style={{ fontWeight: 700 }}>{title}</div>
    </div>
  );
}

function Subtle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 12, opacity: 0.8, marginTop: 8, textAlign: "center" }}>
      {children}
    </div>
  );
}

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = React.useState(false);

  // Detect admin group membership once after auth
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const session = await fetchAuthSession();
        const groups =
          session.tokens?.idToken?.payload?.["cognito:groups"] as string[] | undefined;
        if (alive) setIsAdmin(Array.isArray(groups) && groups.includes("ADMIN"));
      } catch {
        if (alive) setIsAdmin(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <Authenticator
      /** optional but explicit for clarity with email login */
      loginMechanisms={["email"]}
      initialState="signIn"
      /** Customize the per-step UIs */
      components={{
        /** Sign In card customizations */
        SignIn: {
          Header: () => <BrandHeader title="Sign into Content Hub" />,
          Footer: () => (
            <Subtle>
              Trouble signing in? Use “Reset password” or Contact Support.
            </Subtle>
          ),
        },
        /** Sign Up card customizations (shown only if self sign-up is enabled) */
        SignUp: {
          Header: () => <BrandHeader title="Create your account" />,
          Footer: () => (
            <Subtle>
              By continuing you agree to the Terms of Use and Privacy Policy.
            </Subtle>
          ),
        },
        /** Password reset */
        ForgotPassword: {
          Header: () => <BrandHeader title="Reset your password" />,
          Footer: () => (
            <Subtle>
              You’ll receive a code by email to complete the reset.
            </Subtle>
          ),
        },
        /** Email/code confirmation after sign-up */
        ConfirmSignUp: {
          Header: () => <BrandHeader title="Confirm your email" />,
        },
        /** TOTP setup screen (when MFA TOTP is required or user opts in) */
        SetupTotp: {
          Header: () => <BrandHeader title="Set up your authenticator app" />,
          Footer: () => (
            <Subtle>
              Scan the QR code with an authenticator app (e.g., Microsoft/Google
              Authenticator), then enter the 6-digit code to verify.
            </Subtle>
          ),
        },
      }}
      /** Field labels/placeholders/hints */
      formFields={{
        signIn: {
          username: {
            label: "Work email",
            placeholder: "you@company.com",
            isRequired: true,
          },
          password: {
            label: "Password",
            placeholder: "Enter your password",
            isRequired: true,
          },
        },
        signUp: {
          email: {
            label: "Work email",
            placeholder: "you@company.com",
            isRequired: true,
          },
          password: {
            label: "Password",
            placeholder: "Min 8 chars, 1 upper, 1 number",
            isRequired: true,
            // Note: enforce the real rules in backend.ts (Cognito policy). This text is just a hint.
          },
          confirm_password: {
            label: "Confirm password",
            placeholder: "Re-enter password",
            isRequired: true,
          },
          // If you require extra attributes in auth/resource.ts, add them here too:
          // given_name: { label: "First name", required: true, order: 1 },
          // family_name: { label: "Last name", required: true, order: 2 },
        },
      }}
      // hideSignUp // <- uncomment if your pool is admin-create-only
    >
      {({ user, signOut }) => (
        <>
          <StagingBar stagingVersion={1} path={1} release={1.0} lastBuild="07/28/2025" />
          <TopNavBar
            username={user?.signInDetails?.loginId || user?.username || "User"}
            isLoggedIn={!!user}
            isAdmin={isAdmin}
            onLogout={signOut}
          />
          {children}
        </>
      )}
    </Authenticator>
  );
}
