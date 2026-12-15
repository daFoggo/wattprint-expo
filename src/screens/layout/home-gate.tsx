import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { SnackbarHost } from '@/screens/layout/snackbar-host';
import { homeQuery } from '@/features/household/queries';

export type HomeGateProps = {
  noHome: ReactNode;
  aboveTabBar: boolean;
  children: ReactNode;
};

/** Shows `noHome` to a user without a home. One snackbar host serves both, so it never remounts. */
export function HomeGate({ noHome, aboveTabBar, children }: HomeGateProps) {
  const missing = useQuery(homeQuery()).data === null;
  return (
    <>
      {missing ? noHome : children}
      <SnackbarHost aboveTabBar={!missing && aboveTabBar} />
    </>
  );
}
