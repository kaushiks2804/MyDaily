export type ThemeMode = 'LIGHT' | 'DARK';
export type WeekStartDay = 'MONDAY' | 'SUNDAY';
export type TaskView =
  | 'TODAY'
  | 'UPCOMING'
  | 'ALL'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'OVERDUE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type RecurrenceType = 'NONE' | 'DAILY' | 'WEEKDAYS' | 'WEEKLY' | 'MONTHLY';
export type ChecklistColumnMode = 'DATES' | 'DAYS' | 'WEEKS' | 'CUSTOM';
export type ChecklistCellState = 'EMPTY' | 'DONE' | 'FAILED';
export type TrophySourceType = 'TASK' | 'CHECKLIST_DAY' | 'STREAK_BONUS';

export interface LeagueInfo {
  id: string;
  name: string;
  tier: string;
  minTrophies: number;
  maxTrophies?: number;
  accentColor: string;
}

export interface TrophyEvent {
  id: string;
  delta: number;
  reason: string;
  sourceType: TrophySourceType;
  sourceId?: string;
  sourceDate?: string;
  createdAt: string;
}

export interface GameProfile {
  trophies: number;
  totalEarned: number;
  totalLost: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate?: string;
  currentLeague: LeagueInfo;
  nextLeague?: LeagueInfo;
  trophiesToNextLeague: number;
  leagueProgressPercentage: number;
  allLeagues: LeagueInfo[];
  recentEvents: TrophyEvent[];
}

export interface TrophyAwardResult {
  delta: number;
  reason?: string;
  totalTrophies: number;
  currentStreak: number;
  currentLeague: LeagueInfo;
  promoted: boolean;
  previousLeague: LeagueInfo;
}

export interface UserPreference {
  theme: ThemeMode;
  weekStartsOn: WeekStartDay;
  defaultTaskView: TaskView;
  updatedAt: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  preferences: UserPreference;
}

export interface AuthResponse {
  accessToken: string;
  expiresInMs: number;
  user: User;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  category?: Category;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  dueTime?: string;
  recurrenceType: RecurrenceType;
  recurrenceInterval: number;
  completedAt?: string;
  trophiesAwarded: number;
  subtasks: Subtask[];
  overdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskPayload {
  title: string;
  description?: string;
  categoryId?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string | null;
  dueTime?: string | null;
  recurrenceType: RecurrenceType;
  recurrenceInterval: number;
  subtasks?: { title: string; completed: boolean; sortOrder?: number }[];
}

export interface TaskStatusUpdateResponse {
  task: Task;
  nextRecurringTask?: Task;
  trophyAward?: TrophyAwardResult;
}

export interface ChecklistSummary {
  id: string;
  title: string;
  description?: string;
  category?: string;
  startDate: string;
  endDate: string;
  columnMode: ChecklistColumnMode;
  archived: boolean;
  archivedAt?: string;
  rowCount: number;
  columnCount: number;
  totalBoxes: number;
  checkedBoxes: number;
  completionPercentage: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistRow {
  id: string;
  label: string;
  sortOrder: number;
  checkedCount: number;
  failedCount: number;
  totalCount: number;
  completionPercentage: number;
  updatedAt: string;
}

export interface ChecklistColumn {
  id: string;
  label: string;
  columnDate?: string;
  sortOrder: number;
  checkedCount: number;
  failedCount: number;
  totalCount: number;
  completionPercentage: number;
  dayTrophyScore: number;
  updatedAt: string;
}

export interface ChecklistCell {
  rowId: string;
  columnId: string;
  checked: boolean;
  state: ChecklistCellState;
  checkedAt?: string;
  updatedAt: string;
}

export interface ChecklistDetail {
  id: string;
  title: string;
  description?: string;
  category?: string;
  startDate: string;
  endDate: string;
  columnMode: ChecklistColumnMode;
  archived: boolean;
  archivedAt?: string;
  totalBoxes: number;
  checkedBoxes: number;
  failedBoxes: number;
  completionPercentage: number;
  totalTrophiesFromChecklist: number;
  rows: ChecklistRow[];
  columns: ChecklistColumn[];
  cells: ChecklistCell[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateChecklistPayload {
  title: string;
  description?: string;
  category?: string;
  startDate: string;
  endDate: string;
  columnMode: ChecklistColumnMode;
  rows: string[];
  columns?: string[];
}

export interface ToggleCellResponse {
  checklistId: string;
  cell: ChecklistCell;
  totalBoxes: number;
  checkedBoxes: number;
  failedBoxes: number;
  completionPercentage: number;
  rowCheckedCount: number;
  rowFailedCount: number;
  rowCompletionPercentage: number;
  columnCheckedCount: number;
  columnFailedCount: number;
  columnCompletionPercentage: number;
  columnDayScore: number;
  trophyAward?: TrophyAwardResult;
}

export interface TodayChecklistProgress {
  checklistId: string;
  title: string;
  category?: string;
  checkedToday: number;
  totalToday: number;
  completionPercentage: number;
}

export interface DashboardSummary {
  today: string;
  totalTodayTasks: number;
  completedTodayTasks: number;
  pendingTodayTasks: number;
  overdueTasks: number;
  todayCompletionPercentage: number;
  activeChecklistCount: number;
  todayChecklistChecked: number;
  todayChecklistTotal: number;
  todayChecklistPercentage: number;
  todayChecklists: TodayChecklistProgress[];
  todayTasks: Task[];
  upcomingDeadlines: Task[];
  overdueTaskList: Task[];
}

export interface CalendarDayIndicator {
  date: string;
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  hasOverdue: boolean;
}

export interface CalendarMonthData {
  year: number;
  month: number;
  startDate: string;
  endDate: string;
  days: Record<string, CalendarDayIndicator>;
  overlappingChecklists: ChecklistSummary[];
  tasks: Task[];
}

export interface ApiErrorPayload {
  status: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  fieldErrors?: Record<string, string>;
}
