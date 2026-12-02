export const paths = {
  login: '/login',
  signup: '/signup',
  passwordReset: '/login/reset',
  home: '/',
  me: '/me',
  nutrition: '/me/nutrition',
  progress: '/me/progress',
  newReport: '/me/progress/new-report',
  reports: '/me/progress/reports',
  report: (id: string) => `/me/progress/reports/${encodeURIComponent(id)}`,
  trainerChat: '/me/trainer',
  admin: '/admin',
  adminChat: (clientId: string) => `/admin/chat/${encodeURIComponent(clientId)}`,
  adminClient: (clientId: string) => `/admin/client/${encodeURIComponent(clientId)}`,
  adminNutrition: '/admin/nutrition',
  adminDayPlans: (category: string, subcategory: string) =>
    `/admin/nutrition/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}`,
  adminDayPlanCreate: (category: string, subcategory: string) =>
    `/admin/nutrition/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}/create`,
  adminAssignNutrition: (clientId: string) =>
    `/admin/client/${encodeURIComponent(clientId)}/add-nutrition`,
} as const;

export const trainerReportPaths = {
  list: (clientId: string) => `${paths.adminClient(clientId)}/reports`,
  detail: (clientId: string, reportId: string) =>
    `${paths.adminClient(clientId)}/reports/${encodeURIComponent(reportId)}`,
};

export const trainerChatList = '/admin/chat';
