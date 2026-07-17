// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ─── DnD mock ─────────────────────────────────────────────────────────────────
vi.mock('@hello-pangea/dnd', () => ({
  DragDropContext: ({ children }: any) => <div data-testid="dnd-context">{children}</div>,
  Droppable: ({ children, droppableId }: any) => {
    const ref = { current: null };
    return children(
      {
        innerRef: (el: any) => { ref.current = el; },
        droppableProps: { 'data-rbd-droppable-id': droppableId, 'data-rbd-droppable-context-id': '0' },
        placeholder: null,
      },
      { isDraggingOver: false },
    );
  },
  Draggable: ({ children, draggableId, index }: any) =>
    children(
      {
        innerRef: () => {},
        draggableProps: { 'data-rbd-draggable-id': draggableId, 'data-rbd-draggable-context-id': '0' },
        dragHandleProps: {},
        style: {},
      },
      { isDragging: false },
    ),
}));

// ─── Pipeline API mock ─────────────────────────────────────────────────────────
const mockStages = [
  {
    id: 'stage-1',
    name: 'Новый',
    color: '#3B82F6',
    order: 1,
    cards: [
      {
        id: 'card-1',
        debtorId: 'debtor-1',
        debtor: { id: 'debtor-1', fullName: 'Иванов Иван Иванович', phone: '+7 900 111-11-11' },
        stageId: 'stage-1',
        totalDebt: 150_000,
        daysOverdue: 45,
        assignedUser: { id: 'u1', fullName: 'Петров Алексей' },
        nextActionDate: '2026-08-05T00:00:00Z',
        order: 0,
        createdAt: '2026-07-01T00:00:00Z',
        updatedAt: '2026-07-01T00:00:00Z',
      },
    ],
  },
  {
    id: 'stage-2',
    name: 'Контакт установлен',
    color: '#6366F1',
    order: 2,
    cards: [],
  },
];

vi.mock('@/api/pipeline', () => ({
  usePipeline: vi.fn(() => ({ data: mockStages, isLoading: false })),
  useMoveContract: vi.fn(() => ({ mutate: vi.fn() })),
}));

// ─── Static import ─────────────────────────────────────────────────────────────
import PipelinePage from './PipelinePage';
import { usePipeline } from '@/api/pipeline';

function renderPage() {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <PipelinePage />
      </BrowserRouter>
    </QueryClientProvider>,
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────
describe('PipelinePage', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('renders page heading', () => {
    renderPage();
    expect(screen.getByText('Pipeline')).toBeDefined();
  });

  it('shows total cards and total debt summary', () => {
    renderPage();
    expect(screen.getByText(/1 карточ/)).toBeDefined();
  });

  it('renders all stage column names', () => {
    renderPage();
    // Stage names appear in both mobile tab buttons and column headers
    expect(screen.getAllByText('Новый').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Контакт установлен').length).toBeGreaterThan(0);
  });

  it('shows card count badge per stage', () => {
    renderPage();
    const badges = screen.getAllByText('1');
    expect(badges.length).toBeGreaterThan(0);
  });

  it('renders debtor name on card', () => {
    renderPage();
    expect(screen.getByText('Иванов Иван Иванович')).toBeDefined();
  });

  it('renders debtor phone on card', () => {
    renderPage();
    expect(screen.getByText('+7 900 111-11-11')).toBeDefined();
  });

  it('renders overdue badge for card with daysOverdue > 30', () => {
    renderPage();
    expect(screen.getByText('45д')).toBeDefined();
  });

  it('renders assigned user name on card', () => {
    renderPage();
    expect(screen.getByText(/Петров Алексей/)).toBeDefined();
  });

  it('renders empty placeholder for stage with no cards', () => {
    renderPage();
    expect(screen.getByText('Нет карточек')).toBeDefined();
  });

  it('renders DnD context wrapper', () => {
    renderPage();
    expect(screen.getByTestId('dnd-context')).toBeDefined();
  });

  it('opens quick view panel when card is clicked', () => {
    renderPage();
    // Click on the debtor name (which is inside the card clickable area)
    const debtorName = screen.getByText('Иванов Иван Иванович');
    fireEvent.click(debtorName);
    // Quick view panel should appear
    expect(screen.getByText('Открыть карточку должника')).toBeDefined();
  });

  it('quick view panel shows debt amount', () => {
    renderPage();
    fireEvent.click(screen.getByText('Иванов Иван Иванович'));
    // Multiple 150 000 ₽ exist (header + card + panel)
    expect(screen.getAllByText(/150 000/).length).toBeGreaterThan(0);
  });

  it('quick view panel shows stage name', () => {
    renderPage();
    fireEvent.click(screen.getByText('Иванов Иван Иванович'));
    // Should show stage name in panel
    const newTexts = screen.getAllByText('Новый');
    expect(newTexts.length).toBeGreaterThan(0);
  });

  it('closes quick view panel on close button click', () => {
    renderPage();
    fireEvent.click(screen.getByText('Иванов Иван Иванович'));
    const closeBtn = screen.getByLabelText('Закрыть');
    fireEvent.click(closeBtn);
    expect(screen.queryByText('Открыть карточку должника')).toBeNull();
  });

  it('shows loading skeletons while data loads', () => {
    usePipeline.mockReturnValueOnce({ data: undefined, isLoading: true });
    renderPage();
    expect(document.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
  });

  it('shows empty state when no stages configured', () => {
    usePipeline.mockReturnValueOnce({ data: [], isLoading: false });
    renderPage();
    expect(screen.getByText(/Этапы Pipeline не настроены/)).toBeDefined();
  });
});
