import { Navigate, type RouteObject } from 'react-router';
import { AuthLayout } from '@/widgets/shell/AuthLayout';
import { ClientShell } from '@/widgets/shell/ClientShell';
import { TrainerShell } from '@/widgets/shell/TrainerShell';
import { paths, trainerChatList } from './paths';
import { RouteError } from './RouteError';
import { SessionAccess } from './SessionAccess';

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    hydrateFallbackElement: <div className="min-h-dvh bg-canvas" aria-busy="true" />,
    children: [
      {
        path: '/prototype',
        lazy: async () => ({
          Component: (await import('@/pages/prototype/PrototypePage')).PrototypePage,
        }),
      },
      {
        Component: AuthLayout,
        children: [
          {
            path: paths.login,
            lazy: async () => ({ Component: (await import('@/pages/auth/LoginPage')).LoginPage }),
          },
          {
            path: paths.signup,
            lazy: async () => ({
              Component: (await import('@/pages/auth/SignupPage')).SignupPage,
            }),
          },
          {
            path: paths.passwordReset,
            lazy: async () => ({
              Component: (await import('@/pages/auth/PasswordResetPage')).PasswordResetPage,
            }),
          },
        ],
      },
      {
        element: (
          <SessionAccess role="client">
            <ClientShell />
          </SessionAccess>
        ),
        children: [
          {
            path: paths.home,
            lazy: async () => ({
              Component: (await import('@/pages/client-home/ClientHomePage')).ClientHomePage,
            }),
          },
          {
            path: paths.me,
            lazy: async () => ({
              Component: (await import('@/pages/client-profile/ClientProfilePage'))
                .ClientProfilePage,
            }),
          },
          {
            path: paths.nutrition,
            lazy: async () => ({
              Component: (await import('@/pages/client-nutrition/ClientNutritionPage'))
                .ClientNutritionPage,
            }),
          },
          {
            path: paths.progress,
            lazy: async () => ({
              Component: (await import('@/pages/progress/ProgressPage')).ProgressPage,
            }),
          },
          {
            path: paths.newReport,
            lazy: async () => ({
              Component: (await import('@/pages/new-report/NewReportPage')).NewReportPage,
            }),
          },
          {
            path: paths.reports,
            lazy: async () => ({
              Component: (await import('@/pages/reports/ReportsPage')).ReportsPage,
            }),
          },
          {
            path: `${paths.reports}/:reportId`,
            lazy: async () => ({
              Component: (await import('@/pages/reports/ReportPage')).ReportPage,
            }),
          },
          {
            path: paths.trainerChat,
            lazy: async () => ({
              Component: (await import('@/pages/chat/ChatPage')).ClientChatPage,
            }),
          },
          { path: '/trainer', element: <Navigate to={paths.trainerChat} replace /> },
        ],
      },
      {
        element: (
          <SessionAccess role="trainer">
            <TrainerShell />
          </SessionAccess>
        ),
        children: [
          {
            path: paths.admin,
            lazy: async () => ({ Component: (await import('@/pages/admin/AdminPage')).AdminPage }),
          },
          {
            path: trainerChatList,
            lazy: async () => ({
              Component: (await import('@/pages/chat/ChatPage')).TrainerChatPage,
            }),
          },
          {
            path: `${trainerChatList}/:clientId`,
            lazy: async () => ({
              Component: (await import('@/pages/chat/ChatPage')).TrainerChatPage,
            }),
          },
          {
            path: '/admin/client/:clientId',
            lazy: async () => ({
              Component: (await import('@/pages/admin-client/AdminClientPage')).AdminClientPage,
            }),
          },
          {
            path: '/admin/client/:clientId/reports',
            lazy: async () => ({
              Component: (await import('@/pages/reports/ReportsPage')).ReportsPage,
            }),
          },
          {
            path: '/admin/client/:clientId/reports/:reportId',
            lazy: async () => ({
              Component: (await import('@/pages/reports/ReportPage')).ReportPage,
            }),
          },
          {
            path: '/admin/client/:clientId/add-nutrition',
            lazy: async () => ({
              Component: (await import('@/pages/assign-nutrition/AssignNutritionPage'))
                .AssignNutritionPage,
            }),
          },
          {
            path: '/admin/client/:clientId/add-nutritoin',
            element: <Navigate to="../add-nutrition" relative="path" replace />,
          },
          {
            path: paths.adminNutrition,
            lazy: async () => ({
              Component: (await import('@/pages/nutrition-library/NutritionLibraryPage'))
                .NutritionLibraryPage,
            }),
          },
          {
            path: `${paths.adminNutrition}/:category/:subcategory`,
            lazy: async () => ({
              Component: (await import('@/pages/nutrition-library/DayPlansPage')).DayPlansPage,
            }),
          },
          {
            path: `${paths.adminNutrition}/:category/:subcategory/create`,
            lazy: async () => ({
              Component: (await import('@/pages/nutrition-library/DayPlanCreatePage'))
                .DayPlanCreatePage,
            }),
          },
        ],
      },
      {
        path: '*',
        lazy: async () => ({
          Component: (await import('@/pages/not-found/NotFoundPage')).NotFoundPage,
        }),
      },
    ],
  },
];
