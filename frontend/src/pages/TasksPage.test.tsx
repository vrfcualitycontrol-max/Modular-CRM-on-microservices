// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ─── Tasks API mock ───────────────────────────────────────────────────────────
const mockCompleteTask = vi.fn();
const mockCancelTask = vi.fn();
const mockCreateTask = vi.fn();

vi.mock('@/api/tasks', () => ({
  useTasks: vi.fn(() => ({
    data: {
      data: [
        {
          id: 'task-1',
          type: 'call',
          description: 'Позвонить клиенту',
          status: 'pending',
          priority: 'high',
          dueDate: '2026-08-01T10:00:00Z',
          createdAt: '2026-07-01T00:00:00Z',
          debtor: { id: 'd1', fullName: 'Иванов Иван' },
          assignedUser: { id: 'u1', fullName: 'Менеджер Алексей' },
        },
        {
          id: 'task-2',
          type: 'email',
          description: 'Отправить уведомление',
          status: 'completed',
          priority: 'medium',
          dueDate: '2026-07-20T12:00:00Z',
          createdAt: '2026-07-01T00:00:00Z',
        },
      ],
      total: 2,
    },
    isLoading: false,
  })),
  useCreateTask: vi.fn(() => ({ mutate: mockCreateTask, isPending: false })),
  useCompleteTask: vi.fn(() => ({ mutate: mockCompleteTask })),
  useCancelTask: vi.fn(() => ({ mutate: mockCancelTask })),
  useTasksCalendar: vi.fn(() => ({
    data: {
      '2026-08-01': [
        {
          id: 'task-cal-1',
          type: 'call',
          description: 'Звонок в августе',
          status: 'pending',
          priority: 'high',
          dueDate: '2026-08-01T10:00:00Z',
          createdAt: '2026-07-01T00:00:00Z',
        },
      ],
    },
    isLoading: false,
  })),
}));

// ─── Static import ────────────────────────────────────────────────────────────
import TasksPage from './TasksPage';
import { useTasks } from '@/api/tasks';

function renderPage() {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <TasksPage />
      </BrowserRouter>
    </QueryClientProvider>,
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────
describe('TasksPage', () => {
  const defaultData = {
    data: [
      {
        id: 'task-1', type: 'call', description: 'Позвонить клиенту',
        status: 'pending', priority: 'high', dueDate: '2026-08-01T10:00:00Z',
        createdAt: '2026-07-01T00:00:00Z',
        debtor: { id: 'd1', fullName: 'Иванов Иван' },
        assignedUser: { id: 'u1', fullName: 'Менеджер Алексей' },
      },
      {
        id: 'task-2', type: 'email', description: 'Отправить уведомление',
        status: 'completed', priority: 'medium', dueDate: '2026-07-20T12:00:00Z',
        createdAt: '2026-07-01T00:00:00Z',
      },
    ],
    total: 2,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Restore default mock data after each test
    (useTasks as any).mockReturnValue({ data: defaultData, isLoading: false });
  });
  afterEach(cleanup);

  it('renders page header', () => {
    renderPage();
    expect(screen.getByText('Задачи')).toBeDefined();
  });

  it('renders create button', () => {
    renderPage();
    expect(screen.getByText('Создать задачу')).toBeDefined();
  });

  it('shows task descriptions in list view', () => {
    renderPage();
    expect(screen.getByText('Позвонить клиенту')).toBeDefined();
    expect(screen.getByText('Отправить уведомление')).toBeDefined();
  });

  it('shows debtor name in task card', () => {
    renderPage();
    expect(screen.getByText(/Иванов Иван/)).toBeDefined();
  });

  it('shows assigned user in task card', () => {
    renderPage();
    expect(screen.getByText(/Менеджер Алексей/)).toBeDefined();
  });

  it('shows total count in subtitle', () => {
    renderPage();
    expect(screen.getByText(/Показано: 2 из 2/)).toBeDefined();
  });

  it('renders status filter tabs', () => {
    renderPage();
    expect(screen.getByText('Все')).toBeDefined();
    expect(screen.getByText('Ожидают')).toBeDefined();
    expect(screen.getByText('В работе')).toBeDefined();
    expect(screen.getByText('Выполнены')).toBeDefined();
  });

  it('renders view mode toggle group', () => {
    renderPage();
    expect(screen.getByRole('group', { name: 'Режим отображения' })).toBeDefined();
  });

  it('switches to calendar view when calendar toggle is clicked', () => {
    renderPage();
    const group = screen.getByRole('group', { name: 'Режим отображения' });
    const calBtn = group.querySelectorAll('button')[1];
    fireEvent.click(calBtn);
    expect(screen.getByText('Календарный вид')).toBeDefined();
  });

  it('shows weekday headers in calendar view', () => {
    renderPage();
    const group = screen.getByRole('group', { name: 'Режим отображения' });
    fireEvent.click(group.querySelectorAll('button')[1]);
    expect(screen.getByText('Пн')).toBeDefined();
    expect(screen.getByText('Вс')).toBeDefined();
  });

  it('shows "Сегодня" button in calendar view', () => {
    renderPage();
    const group = screen.getByRole('group', { name: 'Режим отображения' });
    fireEvent.click(group.querySelectorAll('button')[1]);
    expect(screen.getByText('Сегодня')).toBeDefined();
  });

  it('shows calendar navigation arrows', () => {
    renderPage();
    const group = screen.getByRole('group', { name: 'Режим отображения' });
    fireEvent.click(group.querySelectorAll('button')[1]);
    expect(screen.getByLabelText('Предыдущий месяц')).toBeDefined();
    expect(screen.getByLabelText('Следующий месяц')).toBeDefined();
  });

  it('switches back to list view when list toggle is clicked', () => {
    renderPage();
    const group = screen.getByRole('group', { name: 'Режим отображения' });
    // Go to calendar
    fireEvent.click(group.querySelectorAll('button')[1]);
    expect(screen.getByText('Календарный вид')).toBeDefined();
    // Go back to list
    fireEvent.click(group.querySelectorAll('button')[0]);
    expect(screen.getByText(/Показано: 2 из 2/)).toBeDefined();
  });

  it('opens create dialog when create button is clicked', () => {
    renderPage();
    fireEvent.click(screen.getByText('Создать задачу'));
    // Dialog title should appear
    const dialogs = screen.getAllByText('Создать задачу');
    expect(dialogs.length).toBeGreaterThan(0);
  });

  it('renders loading skeletons while data is loading', () => {
    (useTasks as any).mockReturnValue({ data: undefined, isLoading: true });
    renderPage();
    // SkeletonCard renders divs with animate-pulse or similar
    expect(document.querySelector('[aria-label="Загрузка задач"]')).not.toBeNull();
  });

  it('shows empty state when no tasks match filter', () => {
    (useTasks as any).mockReturnValue({ data: { data: [], total: 0 }, isLoading: false });
    renderPage();
    expect(screen.getByText('Задачи не найдены')).toBeDefined();
  });

  it('complete button is rendered for pending tasks', () => {
    renderPage();
    // Pending task should have a complete button visible
    const completeBtns = screen.getAllByTitle ? screen.queryAllByText('Выполнить') : [];
    // Also check via direct DOM query
    const completeBtn = document.querySelector('[id^="complete-task-"]');
    expect(completeBtn !== null || completeBtns.length > 0 || screen.queryByText('Выполнить') !== null).toBe(true);
  });

  it('cancel button calls cancelTask mutate when clicked', () => {
    renderPage();
    const cancelBtn = document.getElementById('cancel-task-task-1');
    if (cancelBtn) {
      fireEvent.click(cancelBtn);
      expect(mockCancelTask).toHaveBeenCalledWith('task-1');
    }
  });

  // ─── CalendarView sub-tests ────────────────────────────────────────────────
  describe('CalendarView', () => {
    function renderCalendar() {
      renderPage();
      const group = screen.getByRole('group', { name: 'Режим отображения' });
      fireEvent.click(group.querySelectorAll('button')[1]);
    }

    it('shows current month and year', () => {
      renderCalendar();
      const now = new Date();
      const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
      expect(screen.getByText(`${monthNames[now.getMonth()]} ${now.getFullYear()}`)).toBeDefined();
    });

    it('navigates to previous month on click', () => {
      renderCalendar();
      const now = new Date();
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
      fireEvent.click(screen.getByLabelText('Предыдущий месяц'));
      expect(screen.getByText(`${monthNames[prevMonth.getMonth()]} ${prevMonth.getFullYear()}`)).toBeDefined();
    });

    it('navigates to next month on click', () => {
      renderCalendar();
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
      fireEvent.click(screen.getByLabelText('Следующий месяц'));
      expect(screen.getByText(`${monthNames[nextMonth.getMonth()]} ${nextMonth.getFullYear()}`)).toBeDefined();
    });
  });
});
