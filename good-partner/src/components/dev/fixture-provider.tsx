import type { Session, User } from "@supabase/supabase-js";
import { QueryClientProvider } from "@tanstack/react-query";
import { createContext, use, useState, type ReactNode } from "react";
import { InertNavProvider, type AppNav } from "@/components/shell/nav";
import { Region } from "@/components/stage/region";
import { Stage, useStageController, type RegionId } from "@/components/stage/stage";
import { AuthContext, type AuthContextValue } from "@/contexts/auth-context";
import { OverridesCtx, type Overrides } from "@/hooks/overrides";
import type { Fixture, FixtureContent } from "./fixtures";
import { createSandboxClient } from "./sandbox-client";

const FixtureCtx = createContext<Fixture | null>(null);

/** The fixture a scenario renders under; null outside one. */
export function useFixture(): Fixture | null {
  return use(FixtureCtx);
}

/**
 * One gallery scenario's closed world (06 §4.13): the sandbox client, a signed-in `fixture-user`, the
 * overrides every F4 hook reads first, an inert nav, and (unless `bare`) a stage holding the one region.
 */
export function FixtureProvider({
  fixture,
  content,
  region = "today",
  bare = false,
  nav,
  top,
  children,
}: {
  fixture: Fixture;
  content: FixtureContent;
  region?: RegionId;
  bare?: boolean;
  nav?: Partial<AppNav>;
  /** The stage's HUD top row. */
  top?: ReactNode;
  children: ReactNode;
}) {
  const [qc] = useState(() => createSandboxClient(fixture, content));
  const [auth] = useState((): AuthContextValue => {
    const user = {
      id: fixture.userId,
      email: fixture.account.email ?? undefined,
      aud: "authenticated",
      app_metadata: { provider: fixture.account.via },
      user_metadata: {},
      created_at: fixture.profile.createdAt,
    } as unknown as User;
    const session = { user, access_token: "fixture", refresh_token: "fixture" } as unknown as Session;
    return { session, user, userId: fixture.userId, isLoading: false, purchaserReady: true };
  });
  const [overrides] = useState(
    (): Overrides => ({
      now: fixture.now,
      entitlements: fixture.entitlements,
      storeOffer: fixture.storeOffer,
      account: fixture.account,
      cannotStart: content.programs.map((p) => p.programId).filter((id) => !(id in content.sequences)),
    }),
  );
  return (
    <QueryClientProvider client={qc}>
      <AuthContext value={auth}>
        <OverridesCtx value={overrides}>
          <FixtureCtx value={fixture}>
            <InertNavProvider region={region} nav={nav}>
              {bare ? children : <OneRegion region={region} top={top}>{children}</OneRegion>}
            </InertNavProvider>
          </FixtureCtx>
        </OverridesCtx>
      </AuthContext>
    </QueryClientProvider>
  );
}

function OneRegion({ region, top, children }: { region: RegionId; top?: ReactNode; children: ReactNode }) {
  const controller = useStageController(region);
  return (
    <Stage controller={controller} top={top}>
      <Region id={region}>{children}</Region>
    </Stage>
  );
}
