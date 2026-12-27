import { apiClient } from '../api/client';
import type {
  AuthResponse,
  CalendarMonthData,
  Category,
  ChecklistCellState,
  ChecklistDetail,
  ChecklistSummary,
  CreateChecklistPayload,
  DashboardSummary,
  GameProfile,
  Subtask,
  Task,
  TaskPayload,
  TaskPriority,
  TaskStatus,
  TaskStatusUpdateResponse,
  TaskView,
  ThemeMode,
  ToggleCellResponse,
  User,
  UserPreference,
  WeekStartDay,
} from '../types';
import { getLocalToday } from '../utils/date';

export const authApi = {
  register: (payload: { fullName: string; email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/register', payload).then((r) => r.data),
  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  me: () => apiClient.get<User>('/auth/me').then((r) => r.data),
};

export const preferenceApi = {
  get: () => apiClient.get<UserPreference>('/preferences').then((r) => r.data),
  update: (payload: { theme?: ThemeMode; weekStartsOn?: WeekStartDay; defaultTaskView?: TaskView }) =>
    apiClient.put<UserPreference>('/preferences', payload).then((r) => r.data),
  setTheme: (theme: ThemeMode) =>
    apiClient.patch<UserPreference>('/preferences/theme', { theme }).then((r) => r.data),
};

export const dashboardApi = {
  getSummary: (today = getLocalToday()) =>
    apiClient.get<DashboardSummary>('/dashboard', { params: { today } }).then((r) => r.data),
};

export const categoryApi = {
  list: () => apiClient.get<Category[]>('/categories').then((r) => r.data),
  create: (payload: { name: string; color: string }) =>
    apiClient.post<Category>('/categories', payload).then((r) => r.data),
  update: (id: string, payload: { name: string; color: string }) =>
    apiClient.put<Category>(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id: string) => apiClient.delete(`/categories/${id}`),
};

export const taskApi = {
  list: (params: {
    view?: TaskView;
    search?: string;
    status?: TaskStatus | '';
    priority?: TaskPriority | '';
    categoryId?: string;
    date?: string;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }) => {
    const cleanParams: Record<string, string> = { today: getLocalToday() };
    Object.entries(params).forEach(([k, v]) => {
      if (v) cleanParams[k] = v;
    });
    return apiClient.get<Task[]>('/tasks', { params: cleanParams }).then((r) => r.data);
  },
  get: (id: string) =>
    apiClient.get<Task>(`/tasks/${id}`, { params: { today: getLocalToday() } }).then((r) => r.data),
  create: (payload: TaskPayload) =>
    apiClient.post<Task>('/tasks', payload, { params: { today: getLocalToday() } }).then((r) => r.data),
  update: (id: string, payload: TaskPayload) =>
    apiClient.put<Task>(`/tasks/${id}`, payload, { params: { today: getLocalToday() } }).then((r) => r.data),
  updateStatus: (id: string, status: TaskStatus) =>
    apiClient
      .patch<TaskStatusUpdateResponse>(`/tasks/${id}/status`, { status }, { params: { today: getLocalToday() } })
      .then((r) => r.data),
  remove: (id: string) => apiClient.delete(`/tasks/${id}`),
  addSubtask: (taskId: string, title: string) =>
    apiClient.post<Subtask>(`/tasks/${taskId}/subtasks`, { title, completed: false }).then((r) => r.data),
  toggleSubtask: (taskId: string, subtaskId: string) =>
    apiClient.patch<Subtask>(`/tasks/${taskId}/subtasks/${subtaskId}/toggle`).then((r) => r.data),
  deleteSubtask: (taskId: string, subtaskId: string) =>
    apiClient.delete(`/tasks/${taskId}/subtasks/${subtaskId}`),
};

export const checklistApi = {
  list: (archived?: boolean) =>
    apiClient
      .get<ChecklistSummary[]>('/checklists', {
        params: archived === undefined ? {} : { archived },
      })
      .then((r) => r.data),
  get: (id: string) => apiClient.get<ChecklistDetail>(`/checklists/${id}`).then((r) => r.data),
  create: (payload: CreateChecklistPayload) =>
    apiClient.post<ChecklistDetail>('/checklists', payload).then((r) => r.data),
  updateMeta: (id: string, payload: { title: string; description?: string; category?: string }) =>
    apiClient.put<ChecklistSummary>(`/checklists/${id}`, payload).then((r) => r.data),
  updateDateRange: (
    id: string,
    payload: { startDate: string; endDate: string; regenerateDateColumns: boolean; confirmDataLoss: boolean }
  ) => apiClient.put<ChecklistDetail>(`/checklists/${id}/date-range`, payload).then((r) => r.data),
  addRow: (id: string, label: string) =>
    apiClient.post<ChecklistDetail>(`/checklists/${id}/rows`, { label }).then((r) => r.data),
  updateRow: (id: string, rowId: string, label: string) =>
    apiClient.put<ChecklistDetail>(`/checklists/${id}/rows/${rowId}`, { label }).then((r) => r.data),
  deleteRow: (id: string, rowId: string, confirmDataLoss = false) =>
    apiClient
      .delete<ChecklistDetail>(`/checklists/${id}/rows/${rowId}`, { params: { confirmDataLoss } })
      .then((r) => r.data),
  addColumn: (id: string, label: string, columnDate?: string) =>
    apiClient
      .post<ChecklistDetail>(`/checklists/${id}/columns`, { label, columnDate: columnDate || null })
      .then((r) => r.data),
  updateColumn: (id: string, columnId: string, label: string) =>
    apiClient.put<ChecklistDetail>(`/checklists/${id}/columns/${columnId}`, { label }).then((r) => r.data),
  deleteColumn: (id: string, columnId: string, confirmDataLoss = false) =>
    apiClient
      .delete<ChecklistDetail>(`/checklists/${id}/columns/${columnId}`, { params: { confirmDataLoss } })
      .then((r) => r.data),
  toggleCell: (id: string, rowId: string, columnId: string, state: ChecklistCellState) =>
    apiClient
      .put<ToggleCellResponse>(`/checklists/${id}/cells`, {
        rowId,
        columnId,
        checked: state === 'DONE',
        state,
      })
      .then((r) => r.data),
  setArchived: (id: string, archived: boolean) =>
    apiClient.patch<ChecklistSummary>(`/checklists/${id}/archive`, { archived }).then((r) => r.data),
  remove: (id: string) => apiClient.delete(`/checklists/${id}`),
  exportCsv: async (id: string, filename: string) => {
    const res = await apiClient.get(`/checklists/${id}/export/csv`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};

export const calendarApi = {
  getMonth: (year: number, month: number) =>
    apiClient
      .get<CalendarMonthData>('/calendar/month', { params: { year, month, today: getLocalToday() } })
      .then((r) => r.data),
};

export const gameApi = {
  getProfile: () => apiClient.get<GameProfile>('/game/profile').then((r) => r.data),
};

export const backupApi = {
  downloadJson: async () => {
    const res = await apiClient.get('/backup/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mydaily-backup-${getLocalToday()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
