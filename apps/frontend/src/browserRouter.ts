import { parameter } from '@repo/votura-validators';
import { createBrowserRouter, redirect, type RouteObject } from 'react-router';
import { AdminRouterOutlet } from './components/AdminRouterOutlet.tsx';
import { AppShellLayout } from './components/AppShellLayout.tsx';
import { AppShellLayoutVoter } from './components/AppShellLayoutVoter.tsx';
import { AuthedRouterOutlet } from './components/AuthedRouterOutlet.tsx';
import { VoterAuthedRouterOutlet } from './components/VoterAuthedRouterOutlet.tsx';
import { AccountView } from './components/views/account/AccountView.tsx';
import { AccountsView } from './components/views/accounts/AccountsView.tsx';
import { ElectionView } from './components/views/election/ElectionView.tsx';
import { ElectionResultsView } from './components/views/electionResults/ElectionResultsView.tsx';
import { ElectionsView } from './components/views/elections/ElectionsView.tsx';
import { ErrorView } from './components/views/error/ErrorView.tsx';
import { NotFoundView } from './components/views/error/NotFoundView.tsx';
import { ForgotPasswordView } from './components/views/login/ForgotPasswordView.tsx';
import { LoginView } from './components/views/login/LoginView.tsx';
import { ResetPasswordView } from './components/views/login/ResetPasswordView.tsx';
import { SetPasswordView } from './components/views/login/SetPasswordView.tsx';
import { VoterView } from './components/views/login/VoterView.tsx';
import { VoterGroupsView } from './components/views/voterGroups/VoterGroupsView.tsx';
import { VoteValidationView } from './components/views/voting/VoteValidationView.tsx';
import { VotingElectionView } from './components/views/voting/VotingElectionView.tsx';
import { VotingHomeView } from './components/views/voting/VotingHomeView.tsx';
import { VotingSubmitView } from './components/views/voting/VotingSubmitView.tsx';
import { VotingSuccessView } from './components/views/voting/VotingSuccessView.tsx';
import { getAuthLocalStorage } from './swr/authTokens.ts';
import { getVoterLocalStorage } from './swr/voterToken.ts';

const routes: RouteObject[] = [
  {
    path: '/',
    loader: (): Response => {
      // Both tokens can be stored when an election editor votes in the same browser. The voter
      // session is the more recent and shorter one, so it wins. /elections stays reachable directly.
      if (getVoterLocalStorage() !== null) {
        return redirect('/votingHome');
      }
      if (getAuthLocalStorage() !== null) {
        return redirect('/elections');
      }
      return redirect('/login');
    },
  },
  {
    path: '/vote',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: VoterView,
  },
  {
    path: '/validate',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: VoteValidationView,
  },
  {
    path: '/login',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: LoginView,
  },
  {
    path: '/set-password',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: SetPasswordView,
  },
  {
    path: '/forgotPassword',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: ForgotPasswordView,
  },
  {
    path: '/resetPassword',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: ResetPasswordView,
  },
  {
    path: `/results/:${parameter.electionId}`,
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: ElectionResultsView,
  },
  {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: VoterAuthedRouterOutlet,
    children: [
      {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Component: AppShellLayoutVoter,
        children: [
          {
            path: '/votingHome',
            children: [
              {
                index: true,
                // eslint-disable-next-line @typescript-eslint/naming-convention
                Component: VotingHomeView,
              },
            ],
          },
          {
            path: `/voting/:${parameter.electionId}`,
            // eslint-disable-next-line @typescript-eslint/naming-convention
            Component: VotingElectionView,
          },
          {
            path: '/voting/submitVote',
            // eslint-disable-next-line @typescript-eslint/naming-convention
            Component: VotingSubmitView,
          },
          {
            path: '/voting/success',
            // eslint-disable-next-line @typescript-eslint/naming-convention
            Component: VotingSuccessView,
          },
        ],
      },
    ],
  },
  {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: AuthedRouterOutlet,
    children: [
      {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        Component: AppShellLayout,
        children: [
          {
            path: '/elections',
            children: [
              {
                index: true,
                // eslint-disable-next-line @typescript-eslint/naming-convention
                Component: ElectionsView,
              },
              {
                path: `:${parameter.electionId}`,
                // eslint-disable-next-line @typescript-eslint/naming-convention
                Component: ElectionView,
              },
            ],
          },
          {
            path: '/voterGroups',
            children: [
              {
                index: true,
                // eslint-disable-next-line @typescript-eslint/naming-convention
                Component: VoterGroupsView,
              },
            ],
          },
          {
            path: '/account',
            children: [
              {
                index: true,
                // eslint-disable-next-line @typescript-eslint/naming-convention
                Component: AccountView,
              },
            ],
          },
          {
            path: '/accounts',
            // eslint-disable-next-line @typescript-eslint/naming-convention
            Component: AdminRouterOutlet,
            children: [
              {
                index: true,
                // eslint-disable-next-line @typescript-eslint/naming-convention
                Component: AccountsView,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    // eslint-disable-next-line @typescript-eslint/naming-convention
    Component: NotFoundView,
  },
];

export const browserRouter = createBrowserRouter([
  {
    // Pathless root route, so errors thrown in any route land here instead of
    // the default error page of react-router, which shows the stack trace.
    // eslint-disable-next-line @typescript-eslint/naming-convention
    ErrorBoundary: ErrorView,
    children: routes,
  },
]);
