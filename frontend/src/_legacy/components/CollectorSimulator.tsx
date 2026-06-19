import React, { useState, useMemo, useEffect } from 'react';
import { ClientData, KanbanStage } from '../types';
import { MOCK_CLIENTS, KANBAN_STAGES_LIST } from '../data';
import { Kanban, Search, PhoneCall, Trash2, Plus, Calendar, BadgeCheck, ListFilter, Users, ArrowRight, MessageSquare, ShieldAlert, Phone, PhoneOff, Cpu, Layers, Radio, Activity, Sparkles, Download } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Area } from 'recharts';

export default function CollectorSimulator() {
  const [clients, setClients] = useState<ClientData[]>(MOCK_CLIENTS);
  const [boardView, setBoardView] = useState<'kanban' | 'registry'>('kanban');
  const [chartPeriod, setChartPeriod] = useState<'day' | 'month'>('day');

  const dailyChartData = [
    { name: 'Пн', Сборы: 120000, Цель: 100000, "PTP обещания": 150000 },
    { name: 'Вт', Сборы: 95000, Цель: 100000, "PTP обещания": 120000 },
    { name: 'Ср', Сборы: 140000, Цель: 110000, "PTP обещания": 180000 },
    { name: 'Чт', Сборы: 110000, Цель: 110000, "PTP обещания": 140000 },
    { name: 'Пт', Сборы: 165000, Цель: 120000, "PTP обещания": 220050 },
    { name: 'Сб', Сборы: 135000, Цель: 120000, "PTP обещания": 190000 },
  ];

  const monthlyChartData = [
    { name: 'Нед 1', Сборы: 580000, Цель: 500000, "PTP обещания": 720000 },
    { name: 'Нед 2', Сборы: 690000, Цель: 600000, "PTP обещания": 850000 },
    { name: 'Нед 3', Сборы: 720000, Цель: 700000, "PTP обещания": 780000 },
    { name: 'Нед 4', Сборы: 890000, Цель: 800000, "PTP обещания": 980000 },
    { name: 'Нед 5', Сборы: 1120000, Цель: 1000000, "PTP обещания": 1240000 },
  ];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDebtorId, setSelectedDebtorId] = useState<string | null>('deb-1');

  // SIP Telephony simulator state
  const [callState, setCallState] = useState<'idle' | 'calling' | 'active'>('idle');
  const [callSeconds, setCallSeconds] = useState(0);

  // Auto dialer queue simulation state
  const [isAutoDialerActive, setIsAutoDialerActive] = useState(false);
  const [sipLine, setSipLine] = useState('SIP-Trunk: Core_Line_03 (Active)');

  // Interactive logger state
  const [callDescription, setCallDescription] = useState('');
  const [callOutcome, setCallOutcome] = useState('Обещание платежа (PTP)');
  const [promisedAmountInput, setPromisedAmountInput] = useState('15000');
  const [promisedDateInput, setPromisedDateInput] = useState('2026-06-15');
  const [loggedInteractions, setLoggedInteractions] = useState<Record<string, Array<{ date: string; text: string; outcome: string }>>>({
    'deb-1': [
      { date: '25.05.2026', text: 'Обещал найти работу и внести первый платеж до конца недели.', outcome: 'Обещание оплаты (PTP)' }
    ],
    'deb-2': [
      { date: '26.05.2026', text: 'Удалось дозвониться. Договорились на разовый платеж 30 мая.', outcome: 'Обещание оплаты (PTP)' }
    ],
    'deb-3': [
      { date: '20.05.2026', text: 'Абонент недоступен. Отправлен повторный досудебный запрос.', outcome: 'Недозвон' }
    ],
    'deb-4': [
      { date: '27.05.2026', text: 'Внесли 75 000 руб. Остаток 5 000 руб обещали закрыть на этой неделе.', outcome: 'Частичная оплата' }
    ]
  });

  const selectedDebtor = useMemo(() => {
    return clients.find((c) => c.id === selectedDebtorId) || null;
  }, [clients, selectedDebtorId]);

  // SIP Call Simulation Effects
  useEffect(() => {
    let interval: any;
    if (callState === 'calling') {
      interval = setTimeout(() => {
        setCallState('active');
        setCallSeconds(1);
      }, 1800);
    } else if (callState === 'active') {
      interval = setInterval(() => {
        setCallSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      clearTimeout(interval);
      clearInterval(interval);
    };
  }, [callState]);

  // Reset call on changing debtor
  useEffect(() => {
    setCallState('idle');
    setCallSeconds(0);
  }, [selectedDebtorId]);

  // Logistic Regression for PTP probability calculation
  const ptpProbabilityInfo = useMemo(() => {
    if (!selectedDebtor) return { probability: 0, formulaArgs: null };
    
    const remaining = selectedDebtor.remainingAmount || 1;
    const promised = parseFloat(promisedAmountInput) || 0;
    // Ratio of promised amount compared to remaining debt ratio
    const ratio = Math.min(1.2, promised / remaining);

    // Days to promised payment from today (2026-05-27)
    let daysToPayment = 5;
    try {
      if (promisedDateInput) {
        const pDate = new Date(promisedDateInput);
        const today = new Date('2026-05-27');
        const diffTime = pDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 0) daysToPayment = diffDays;
      }
    } catch (e) {}

    const overdue = selectedDebtor.daysOverdue || 0;
    const prevContactsCount = loggedInteractions[selectedDebtor.id]?.length || 0;

    // Logistic Regression Equation: z = b0 + b1*X1 + b2*X2 + b3*X3 + b4*X4
    // Where:
    // X1 = Commitment Volume ratio (ratio)
    // X2 = Overdue days penalty (overdue)
    // X3 = Payment delay in days (daysToPayment)
    // X4 = Operator contact counts (prevContactsCount)
    
    const b0 = 1.15;        // Intercept
    const b1 = 2.45;        // Commitment Volume ratio (Higher fraction of debt is good)
    const b2 = -0.012;      // Overdue days penalty (Longer overdue -> lower probability)
    const b3 = -0.075;      // Promise delay days decay (Longer days to wait -> lower probability)
    const b4 = 0.18;        // Historic contacts index (More previous chats -> higher trust)

    const term1 = b1 * ratio;
    const term2 = b2 * overdue;
    const term3 = b3 * daysToPayment;
    const term4 = b4 * prevContactsCount;

    const z = b0 + term1 + term2 + term3 + term4;
    const probability = 1 / (1 + Math.exp(-z));
    
    return {
      probability: Math.round(probability * 100),
      formulaArgs: {
        z: z.toFixed(3),
        b0,
        b1, ratio: ratio.toFixed(2), term1: term1.toFixed(3),
        b2, overdue, term2: term2.toFixed(3),
        b3, daysToPayment, term3: term3.toFixed(3),
        b4, prevContactsCount, term4: term4.toFixed(3)
      }
    };
  }, [selectedDebtor, promisedAmountInput, promisedDateInput, loggedInteractions]);

  // Filter clients based on search query
  const filteredClients = useMemo(() => {
    if (!searchQuery) return clients;
    return clients.filter(
      (c) =>
        c.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery) ||
        c.contractNumber.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [clients, searchQuery]);

  // Re-group clients into Kanban columns
  const kanbanColumns = useMemo(() => {
    const columns: KanbanStage[] = [
      { id: 'new', name: 'New (Новые)', color: 'border-l-slate-400 bg-slate-100 text-slate-700', cards: [] },
      { id: 'negotiation', name: 'Negotiation (Переговоры)', color: 'border-l-slate-400 bg-slate-100 text-slate-700', cards: [] },
      { id: 'ptp', name: 'PTP (Обещание оплаты)', color: 'border-l-slate-900 bg-slate-200 text-slate-900 font-bold', cards: [] },
      { id: 'payment_pending', name: 'Pending (Ожидание)', color: 'border-l-slate-400 bg-slate-100 text-slate-700', cards: [] },
      { id: 'escalated', name: 'Court (Суд / Взыскание)', color: 'border-l-slate-950 bg-slate-200 text-slate-900', cards: [] }
    ];

    filteredClients.forEach((client) => {
      const col = columns.find((c) => c.id === client.stage) || columns[0];
      col.cards.push(client);
    });

    return columns;
  }, [filteredClients]);

  // Handle stage alteration (drag simulation button)
  const handleMoveStage = (clientId: string, targetStage: string) => {
    setClients(
      clients.map((c) => {
        if (c.id === clientId) {
          return { ...c, stage: targetStage };
        }
        return c;
      })
    );
  };

  // Submit interaction logs
  const handleAddCallLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebtorId || !callDescription.trim()) return;

    const todayStr = '27.05.2026';
    const newLog = {
      date: todayStr,
      text: callDescription,
      outcome: callOutcome
    };

    // Add list interaction
    const oldHistory = loggedInteractions[selectedDebtorId] || [];
    setLoggedInteractions({
      ...loggedInteractions,
      [selectedDebtorId]: [newLog, ...oldHistory]
    });

    // If PTP, adjust client properties (e.g. stage moves to PTP or payments pending)
    if (callOutcome === 'Обещание платежа (PTP)') {
      setClients(
        clients.map((c) => {
          if (c.id === selectedDebtorId) {
            return {
              ...c,
              stage: 'ptp',
              lastInteraction: `Обещание оплаты (PTP) на сумму ${promisedAmountInput} руб. Срок: ${promisedDateInput}`,
              lastInteractionDate: todayStr
            };
          }
          return c;
        })
      );
    } else {
      setClients(
        clients.map((c) => {
          if (c.id === selectedDebtorId) {
            return {
              ...c,
              lastInteraction: callDescription,
              lastInteractionDate: todayStr
            };
          }
          return c;
        })
      );
    }

    setCallDescription('');
  };

  const getStageLabel = (stageId: string) => {
    switch (stageId) {
      case 'new': return 'New (Новый)';
      case 'negotiation': return 'Negotiation (Переговоры)';
      case 'ptp': return 'PTP (Обещание)';
      case 'payment_pending': return 'Payment (Ожидание)';
      case 'escalated': return 'Escalated (Суд/Мировой)';
      default: return stageId;
    }
  };

  // Simple XML string escaper to protect Excel sheets parser
  const escapeXml = (unsafe: string) => {
    return unsafe.replace(/[<>&'"]/g, (c) => {
      switch (c) {
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '&': return '&amp;';
        case '\'': return '&apos;';
        case '"': return '&quot;';
        default: return c;
      }
    });
  };

  const exportToXlsx = () => {
    // Excel XML Spreadsheet 2003 / SpreadsheetML format
    // Works flawlessly in Microsoft Excel, Google Sheets, LibreOffice, and has zero format mismatch warnings.
    let xml = '<?xml version="1.0" encoding="utf-8"?>\n';
    xml += '<?mso-application progid="Excel.Sheet"?>\n';
    xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
    xml += ' xmlns:o="urn:schemas-microsoft-com:office:office"\n';
    xml += ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n';
    xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"\n';
    xml += ' xmlns:html="http://www.w3.org/TR/REC-html40">\n';
    
    // Custom Styles
    xml += ' <Styles>\n';
    xml += '  <Style ss:ID="Default" ss:Name="Normal">\n';
    xml += '   <Alignment ss:Vertical="Bottom"/>\n';
    xml += '   <Borders/>\n';
    xml += '   <Font ss:FontName="Calibri" x:CharSet="204" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>\n';
    xml += '   <Interior/>\n';
    xml += '   <NumberFormat/>\n';
    xml += '   <Protection/>\n';
    xml += '  </Style>\n';
    xml += '  <Style ss:ID="Header">\n';
    xml += '   <Font ss:FontName="Calibri" x:CharSet="204" x:Family="Swiss" ss:Size="12" ss:Bold="1" ss:Color="#FFFFFF"/>\n';
    xml += '   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>\n';
    xml += '  </Style>\n';
    xml += '  <Style ss:ID="SubHeader">\n';
    xml += '   <Font ss:FontName="Calibri" x:CharSet="204" x:Family="Swiss" ss:Size="11" ss:Bold="1" ss:Color="#1E293B"/>\n';
    xml += '   <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>\n';
    xml += '  </Style>\n';
    xml += '  <Style ss:ID="BoldText">\n';
    xml += '   <Font ss:FontName="Calibri" x:CharSet="204" x:Family="Swiss" ss:Size="11" ss:Bold="1"/>\n';
    xml += '  </Style>\n';
    xml += '  <Style ss:ID="AmountStyle">\n';
    xml += '   <NumberFormat ss:Format="#,##0\ \0\₽;[Red]\-#,##0\ \0\₽"/>\n';
    xml += '  </Style>\n';
    xml += ' </Styles>\n';

    // --- Worksheet 1: Реестр Должников ---
    xml += ' <Worksheet ss:Name="Реестр должников">\n';
    xml += '  <Table>\n';
    
    // Column sizes
    xml += '   <Column ss:Width="160"/>\n'; // Name
    xml += '   <Column ss:Width="100"/>\n'; // Contract
    xml += '   <Column ss:Width="100"/>\n'; // Phone
    xml += '   <Column ss:Width="100"/>\n'; // Budget
    xml += '   <Column ss:Width="100"/>\n'; // Remaining
    xml += '   <Column ss:Width="80"/>\n';  // Overdue days
    xml += '   <Column ss:Width="130"/>\n'; // Stage
    xml += '   <Column ss:Width="110"/>\n'; // Collector
    xml += '   <Column ss:Width="250"/>\n'; // Last interaction
    
    // Title Row
    xml += '   <Row ss:Height="25">\n';
    xml += '    <Cell ss:MergeAcross="8" ss:StyleID="Header"><Data ss:Type="String">РЕЕСТР ДОЛЖНИКОВ (ТЕКУЩЕЕ СОСТОЯНИЕ ВОРOНКИ)</Data></Cell>\n';
    xml += '   </Row>\n';
    
    // Empty Row
    xml += '   <Row ss:Height="15"/>\n';

    // Table Headers
    xml += '   <Row ss:Height="20">\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">ФИО Должника</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Договор</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Телефон</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Общий долг</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Остаток долга</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Просрочка (дн)</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Этап воронки</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Оператор</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Последнее касание</Data></Cell>\n';
    xml += '   </Row>\n';

    // Data Rows
    clients.forEach(c => {
      const stageName = getStageLabel(c.stage);
      xml += '   <Row>\n';
      xml += `    <Cell><Data ss:Type="String">${escapeXml(c.fullName)}</Data></Cell>\n`;
      xml += `    <Cell><Data ss:Type="String">${escapeXml(c.contractNumber)}</Data></Cell>\n`;
      xml += `    <Cell><Data ss:Type="String">${escapeXml(c.phone)}</Data></Cell>\n`;
      xml += `    <Cell ss:StyleID="AmountStyle"><Data ss:Type="Number">${c.debtAmount}</Data></Cell>\n`;
      xml += `    <Cell ss:StyleID="AmountStyle"><Data ss:Type="Number">${c.remainingAmount}</Data></Cell>\n`;
      xml += `    <Cell><Data ss:Type="Number">${c.daysOverdue}</Data></Cell>\n`;
      xml += `    <Cell><Data ss:Type="String">${escapeXml(stageName)}</Data></Cell>\n`;
      xml += `    <Cell><Data ss:Type="String">${escapeXml(c.collector)}</Data></Cell>\n`;
      xml += `    <Cell><Data ss:Type="String">${escapeXml(c.lastInteraction || 'Нет касаний')}</Data></Cell>\n`;
      xml += '   </Row>\n';
    });

    xml += '  </Table>\n';
    xml += ' </Worksheet>\n';

    // --- Worksheet 2: История Звонков и Аналитика ---
    xml += ' <Worksheet ss:Name="Аналитика и Звонки">\n';
    xml += '  <Table>\n';
    
    xml += '   <Column ss:Width="160"/>\n'; // Variable parameter Name
    xml += '   <Column ss:Width="150"/>\n'; // Value
    xml += '   <Column ss:Width="20"/>\n';
    xml += '   <Column ss:Width="100"/>\n'; // Log details date
    xml += '   <Column ss:Width="150"/>\n'; // Log client name
    xml += '   <Column ss:Width="130"/>\n'; // Outcome label
    xml += '   <Column ss:Width="300"/>\n'; // Log commentary

    // Title Section Left: Standard Stats
    xml += '   <Row ss:Height="25">\n';
    xml += '    <Cell ss:MergeAcross="1" ss:StyleID="Header"><Data ss:Type="String">СВОДНАЯ СТАТИСТИКА</Data></Cell>\n';
    xml += '    <Cell/>\n';
    xml += '    <Cell ss:MergeAcross="3" ss:StyleID="Header"><Data ss:Type="String">ЛОГОВ И ИСТОРИИ ЗВОНКОВ (CALLS REPORT)</Data></Cell>\n';
    xml += '   </Row>\n';

    xml += '   <Row ss:Height="20">\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Показатель</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Значение</Data></Cell>\n';
    xml += '    <Cell/>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Дата</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Клиент</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Результат</Data></Cell>\n';
    xml += '    <Cell ss:StyleID="SubHeader"><Data ss:Type="String">Комментарий оператора</Data></Cell>\n';
    xml += '   </Row>\n';

    // Loop through lines. Since left and right tables have different row counts, let's index them dynamically.
    const totalOverdueAmount = clients.reduce((acc, c) => acc + c.remainingAmount, 0);
    const totalOriginalAmount = clients.reduce((acc, c) => acc + c.debtAmount, 0);
    const activePtps = clients.filter(c => c.stage === 'ptp').length;
    const avgOverdue = Math.round(clients.reduce((acc, c) => acc + c.daysOverdue, 0) / clients.length);

    const statsList = [
      { name: 'Всего должников в базе', val: `${clients.length} чел.` },
      { name: 'Общий долг по портфелю', val: `${totalOriginalAmount.toLocaleString()} ₽` },
      { name: 'Остаток задолженности', val: `${totalOverdueAmount.toLocaleString()} ₽` },
      { name: 'Договоры на стадии PTP', val: `${activePtps} заемщиков` },
      { name: 'Средняя просрочка', val: `${avgOverdue} дней` },
      { name: 'Модель оценки PTP', val: 'Логистическая Регрессия (Active)' }
    ];

    // Flattened logs list
    const allLogs: Array<{ date: string; name: string; outcome: string; comment: string }> = [];
    (Object.entries(loggedInteractions) as Array<[string, Array<{ date: string; text: string; outcome: string }>]>).forEach(([debtorId, logs]) => {
      const debtor = clients.find(c => c.id === debtorId);
      if (!debtor) return;
      logs.forEach(log => {
        allLogs.push({
          date: log.date,
          name: debtor.fullName,
          outcome: log.outcome,
          comment: log.text
        });
      });
    });

    const maxRows = Math.max(statsList.length, allLogs.length);

    for (let i = 0; i < maxRows; i++) {
      xml += '   <Row>\n';
      
      // Left stats columns
      if (i < statsList.length) {
        xml += `    <Cell><Data ss:Type="String">${escapeXml(statsList[i].name)}</Data></Cell>\n`;
        xml += `    <Cell ss:StyleID="BoldText"><Data ss:Type="String">${escapeXml(statsList[i].val)}</Data></Cell>\n`;
      } else {
        xml += '    <Cell/><Cell/>\n';
      }

      // Gap column
      xml += '    <Cell/>\n';

      // Right logs columns
      if (i < allLogs.length) {
        xml += `    <Cell><Data ss:Type="String">${escapeXml(allLogs[i].date)}</Data></Cell>\n`;
        xml += `    <Cell><Data ss:Type="String">${escapeXml(allLogs[i].name)}</Data></Cell>\n`;
        xml += `    <Cell ss:StyleID="BoldText"><Data ss:Type="String">${escapeXml(allLogs[i].outcome)}</Data></Cell>\n`;
        xml += `    <Cell><Data ss:Type="String">${escapeXml(allLogs[i].comment)}</Data></Cell>\n`;
      } else {
        xml += '    <Cell/><Cell/><Cell/><Cell/>\n';
      }

      xml += '   </Row>\n';
    }

    xml += '  </Table>\n';
    xml += ' </Worksheet>\n';

    xml += '</Workbook>\n';

    // Download logic for Excel XML Spreadsheet (Cyrillic-safe format)
    const blob = new Blob([xml], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Soft_Collection_Report_27_05_2026.xls'); // .xls SpreadsheetML
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
      {/* Top Header Panel with "Export Data" button */}
      <div className="xl:col-span-12 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 text-slate-100 p-5 rounded-xl border border-slate-950 shadow-sm">
        <div className="space-y-1">
          <span className="font-mono text-[9px] font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/20 px-2.5 py-1 rounded tracking-wider uppercase">
            Workspace: Live Operator Terminal (27.05.2026)
          </span>
          <h2 className="text-sm font-semibold text-white tracking-tight">Пульт оператора взыскания</h2>
        </div>
        <button
          onClick={exportToXlsx}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg border border-emerald-600 hover:border-emerald-500 cursor-pointer shadow-2xs transition-all tracking-wide"
        >
          <Download size={14} className="text-emerald-100" />
          Экспорт данных (XLSX)
        </button>
      </div>

      {/* Simulation Workspace Panel */}
      <div className="xl:col-span-8 space-y-5">
        {/* Workspace controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <div className="flex bg-white p-0.5 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setBoardView('kanban')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer select-none ${
                boardView === 'kanban' ? 'bg-slate-900 shadow-xs text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Kanban size={13} /> Kanban-доска воронки
            </button>
            <button
              onClick={() => setBoardView('registry')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 cursor-pointer select-none ${
                boardView === 'registry' ? 'bg-slate-900 shadow-xs text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users size={13} /> Таблица реестра
            </button>
          </div>

          <div className="relative w-full sm:w-60">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3">
              <Search size={13} className="text-slate-400" />
            </span>
            <input
              type="text"
              placeholder="Поиск по ФИО, телефону, договору..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 font-sans"
            />
          </div>
        </div>

        {/* View renderers */}
        {boardView === 'kanban' ? (
          <div className="space-y-4">
            {/* Collection Performance Chart Card */}
            <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-2xs space-y-4.5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase font-mono tracking-wider">
                    <Activity size={13} className="text-emerald-500" />
                    Эффективность сборов оператора
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Прогресс фактического возврата средств и обещаний об оплате (PTP) против нормы KPI
                  </p>
                </div>
                
                {/* Period Toggle Selector */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px] font-bold">
                  <button
                    onClick={() => setChartPeriod('day')}
                    className={`px-3 py-1 rounded transition-all cursor-pointer ${
                      chartPeriod === 'day' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    За 6 Дней
                  </button>
                  <button
                    onClick={() => setChartPeriod('month')}
                    className={`px-3 py-1 rounded transition-all cursor-pointer ${
                      chartPeriod === 'month' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    За 5 Недель
                  </button>
                </div>
              </div>

              {/* KPI metrics row */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-emerald-50/50 border border-emerald-500/10 rounded-lg text-center">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-emerald-600 block">Фактический сбор</span>
                  <span className="text-sm font-bold text-slate-900 block mt-1 font-mono">
                    {chartPeriod === 'day' 
                      ? '765,000 ₽' 
                      : '4,000,000 ₽'
                    }
                  </span>
                </div>
                <div className="p-3 bg-indigo-50/50 border border-indigo-500/10 rounded-lg text-center">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-indigo-600 block">KPI План-Сбор</span>
                  <span className="text-sm font-bold text-slate-900 block mt-1 font-mono">
                    {chartPeriod === 'day' 
                      ? '660,000 ₽' 
                      : '3,200,000 ₽'
                    }
                  </span>
                </div>
                <div className="p-3 bg-amber-50/50 border border-amber-500/10 rounded-lg text-center">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-amber-600 block">Выполнение плана</span>
                  <span className={`text-sm font-bold block mt-1 font-mono ${chartPeriod === 'day' ? 'text-emerald-600' : 'text-indigo-650'}`}>
                    {chartPeriod === 'day' ? '115.9%' : '125.0%'}
                  </span>
                </div>
              </div>

              {/* Chart container */}
              <div className="h-44 w-full select-none text-[10px] font-mono">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartPeriod === 'day' ? dailyChartData : monthlyChartData}
                    margin={{ top: 10, right: 10, left: -5, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: '#64748b', fontSize: 9 }}
                      axisLine={false} 
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fill: '#64748b', fontSize: 9 }}
                      tickFormatter={(val) => {
                        if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
                        if (val >= 1000) return `${val / 1000}k`;
                        return val;
                      }}
                      axisLine={false} 
                      tickLine={false}
                    />
                    <Tooltip 
                      formatter={(value: any, name: any) => [
                        `${parseInt(value).toLocaleString()} ₽`, 
                        name
                      ]}
                      contentStyle={{ 
                        background: '#1e293b', 
                        borderColor: '#0f172a',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '11px',
                        fontFamily: 'monospace'
                      }}
                    />
                    <Legend 
                      verticalAlign="top" 
                      height={24}
                      iconSize={8}
                      iconType="circle"
                      wrapperStyle={{ fontSize: '9px', paddingBottom: '10px' }}
                    />
                    
                    {/* Сборы (Facts) as beautiful emerald Bars */}
                    <Bar 
                      dataKey="Сборы" 
                      fill="#10b981" 
                      radius={[4, 4, 0, 0]} 
                      maxBarSize={32}
                    />
                    
                    {/* Цель (Norm Target KPI) as deep slate dashed Line */}
                    <Line 
                      type="monotone" 
                      dataKey="Цель" 
                      stroke="#f59e0b" 
                      strokeWidth={1.8} 
                      dot={{ stroke: '#f59e0b', strokeWidth: 1.5, r: 3, fill: '#fff' }}
                      activeDot={{ r: 5 }}
                    />
                    
                    {/* Promises to Pay trends */}
                    <Line 
                      type="monotone" 
                      dataKey="PTP обещания" 
                      stroke="#6366f1" 
                      strokeDasharray="4 4" 
                      strokeWidth={1.5} 
                      dot={{ stroke: '#6366f1', strokeWidth: 1.5, r: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Kanban View Panel */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 h-[620px] overflow-x-auto pb-2">
            {kanbanColumns.map((col) => (
              <div key={col.id} className="bg-slate-50/50 border border-slate-200 rounded-xl p-3 flex flex-col h-full min-w-[210px]">
                {/* Header info */}
                <div className={`border-l-4 pl-2 py-0.5 mb-4 ${col.color}`}>
                  <h4 className="font-semibold text-xs text-slate-905 truncate leading-none uppercase tracking-wider">{col.name}</h4>
                  <span className="text-[10px] text-slate-500 block mt-1 font-mono">
                    {col.cards.length} дел ({col.cards.reduce((acc, c) => acc + c.remainingAmount, 0).toLocaleString()} ₽)
                  </span>
                </div>

                {/* Cards holder */}
                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  {col.cards.map((card) => {
                    const isSelected = selectedDebtorId === card.id;
                    return (
                      <div
                        key={card.id}
                        onClick={() => setSelectedDebtorId(card.id)}
                        className={`p-4 bg-white rounded-lg border text-left cursor-pointer transition-all shadow-2xs ${
                          isSelected
                            ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                            : 'border-slate-150 hover:border-slate-250 hover:bg-slate-50/30'
                        }`}
                      >
                        <span className="text-[8px] font-mono font-bold bg-slate-140 text-slate-500 border border-slate-200 px-1.5 py-0.5 rounded uppercase">
                          {card.contractNumber}
                        </span>
                        <h5 className="font-semibold text-xs text-slate-800 truncate mt-2">{card.fullName}</h5>
                        
                        <div className="grid grid-cols-2 gap-1.0 text-[10px] text-slate-500 mt-2 font-mono">
                          <div>Долг:</div>
                          <div className="text-right text-slate-905 font-bold">
                            {card.remainingAmount.toLocaleString()} ₽
                          </div>
                          <div>Просрочка:</div>
                          <div className={`text-right font-bold ${card.daysOverdue > 90 ? 'text-red-700' : 'text-slate-800'}`}>
                            {card.daysOverdue} дн.
                          </div>
                        </div>

                        {/* Interactive mover actions */}
                        <div className="border-t border-slate-100 mt-3 pt-2.5 flex items-center justify-between text-[9px] text-slate-400 hover:text-slate-900 hover:font-bold transition-all">
                          <span>Управление карточкой</span>
                          <ArrowRight size={10} />
                        </div>
                      </div>
                    );
                  })}
                  {col.cards.length === 0 && (
                    <div className="h-full border border-dashed border-slate-200 rounded-lg flex items-center justify-center p-6 text-center text-[10px] text-slate-400 font-sans">
                      В этой секции нет дел
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        ) : (
          /* Plain Table Registry list view */
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs h-[620px] overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-205 text-slate-500 font-bold uppercase tracking-wider text-[10px] font-mono">
                  <th className="p-3 w-1/4">Должник / ФИО</th>
                  <th className="p-3">Договор</th>
                  <th className="p-3">Сумма долга</th>
                  <th className="p-3">Просрочка</th>
                  <th className="p-3">Этап воронки</th>
                  <th className="p-3">Куратор</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {filteredClients.map((card) => {
                  const isSelected = selectedDebtorId === card.id;
                  return (
                    <tr
                      key={card.id}
                      onClick={() => setSelectedDebtorId(card.id)}
                      className={`cursor-pointer transition-all ${
                        isSelected ? 'bg-slate-50 text-slate-950 font-medium' : 'hover:bg-slate-50/50'
                      }`}
                    >
                      <td className="p-3 border-r border-slate-100">
                        <span className="font-semibold block text-slate-800">{card.fullName}</span>
                        <span className="text-[10px] text-slate-400 font-mono italic block mt-0.5">{card.phone}</span>
                      </td>
                      <td className="p-3 font-mono">{card.contractNumber}</td>
                      <td className="p-3 font-mono font-bold text-slate-900">{card.remainingAmount.toLocaleString()} ₽</td>
                      <td className="p-3">
                        <span className={`font-semibold font-mono font-bold block ${card.daysOverdue > 90 ? 'text-red-500' : 'text-slate-700'}`}>
                          {card.daysOverdue} дн.
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="bg-slate-100 text-[9px] border border-slate-200 text-slate-650 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
                          {getStageLabel(card.stage)}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500 font-sans">{card.collector}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Operator Logger Panel Side panel */}
      <div className="xl:col-span-4 space-y-4">
        {selectedDebtor ? (
          <>
            {/* Debtor information panel file */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
              <span className="text-[9px] font-bold font-mono text-slate-600 bg-slate-100 px-3 py-1 rounded border border-slate-205 tracking-widest uppercase">
                {getStageLabel(selectedDebtor.stage)}
              </span>
              <h3 className="font-semibold text-sm text-slate-900 mt-2">{selectedDebtor.fullName}</h3>
              
              <div className="space-y-1.5 text-xs font-mono text-slate-500">
                <div className="flex justify-between">
                  <span>Контракт:</span>
                  <span className="text-slate-850 font-semibold">{selectedDebtor.contractNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Телефон:</span>
                  <span className="text-slate-850 font-semibold">{selectedDebtor.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span>Общий долг:</span>
                  <span className="text-slate-850 font-semibold">{selectedDebtor.debtAmount.toLocaleString()} ₽</span>
                </div>
                <div className="flex justify-between">
                  <span>Остаток:</span>
                  <span className="text-slate-850 font-semibold">{selectedDebtor.remainingAmount.toLocaleString()} ₽</span>
                </div>
                <div className="flex justify-between">
                  <span>Просрочка:</span>
                  <span className="text-slate-855 font-semibold">{selectedDebtor.daysOverdue} дн.</span>
                </div>
              </div>

              {/* Stage Mover Selector */}
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <span className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase font-mono">
                  Сменить статус вручную:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {['negotiation', 'ptp', 'payment_pending', 'escalated'].map((st) => (
                    <button
                      key={st}
                      onClick={() => handleMoveStage(selectedDebtor.id, st)}
                      disabled={selectedDebtor.stage === st}
                      className="text-[9px] py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-700 font-mono font-bold rounded-md border border-slate-200 transition-all uppercase cursor-pointer"
                    >
                      {st === 'negotiation' ? 'Переговоры' : st === 'ptp' ? 'Обещание' : st === 'payment_pending' ? 'Ожидание' : 'В суд'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Simulated SIP-Trunk and Dialer Interface */}
            <div className="bg-slate-950 text-slate-100 p-5 rounded-xl border border-slate-900 shadow-md space-y-4">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-800">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold font-mono flex items-center gap-1.5">
                  <Radio size={12} className={callState !== 'idle' ? 'text-emerald-400 animate-pulse' : 'text-slate-500'} /> 
                  SIP-Транк и Дайлер
                </span>
                <span className="text-[9px] font-mono bg-slate-800/80 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded">
                  Line: Connected
                </span>
              </div>

              {/* Call indicator */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-200">
                    {callState === 'idle' && 'Линия свободна (Автообзвон готов)'}
                    {callState === 'calling' && 'Дозвон по SIP-Trunk...'}
                    {callState === 'active' && 'Разговор в эфире'}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    {selectedDebtor.phone}
                  </p>
                </div>
                {callState === 'active' ? (
                  <div className="text-right">
                    <span className="font-mono text-xs text-emerald-400 font-bold bg-emerald-950/50 px-2 py-1 rounded border border-emerald-500/30">
                      {Math.floor(callSeconds / 60).toString().padStart(2, '0')}:
                      {(callSeconds % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                ) : (
                  <span className={`h-2 w-2 rounded-full ${callState === 'calling' ? 'bg-amber-400 animate-ping' : 'bg-slate-600'}`} />
                )}
              </div>

              {/* Animated audio wave when in-call */}
              {callState === 'active' && (
                <div className="flex gap-1 justify-center items-center py-2 h-6">
                  {[...Array(9)].map((_, i) => (
                    <div
                      key={i}
                      className="bg-emerald-400 w-1 rounded-full animate-bounce"
                      style={{
                        height: `${Math.floor(Math.random() * 16) + 4}px`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '0.6s'
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Call action buttons */}
              <div className="grid grid-cols-2 gap-3">
                {callState === 'idle' ? (
                  <button
                    onClick={() => {
                      setCallState('calling');
                      setCallSeconds(0);
                    }}
                    className="col-span-2 select-none py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-emerald-600"
                  >
                    <Phone size={12} /> Начать SIP вызов
                  </button>
                ) : (
                  <button
                    onClick={() => setCallState('idle')}
                    className="col-span-2 select-none py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded text-[10px] tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-rose-600"
                  >
                    <PhoneOff size={12} /> Разорвать соединение
                  </button>
                )}
              </div>
            </div>

            {/* Operator interaction logger log */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                <PhoneCall className="text-slate-900" size={14} /> Фиксация исхода звонка (Call Logging)
              </h4>

              <form onSubmit={handleAddCallLog} className="space-y-4 text-xs">
                {/* Outcome select */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase font-mono">Результат:</label>
                  <select
                    value={callOutcome}
                    onChange={(e) => setCallOutcome(e.target.value)}
                    className="w-full border border-slate-200 bg-slate-50 font-sans py-1.5 px-2 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="Обещание платежа (PTP)">Обещание платежа (PTP)</option>
                    <option value="Недозвон (Ожижает повтор)">Недозвон (Ожидает повтор)</option>
                    <option value="Категорический отказ (В Суд)">Категорический отказ (В Суд)</option>
                    <option value="Частичная оплата">Частичная оплата</option>
                  </select>
                </div>

                {/* Sub-inputs for PTP outcome */}
                {callOutcome === 'Обещание платежа (PTP)' && (
                  <div className="space-y-3 animate-fade-in">
                    <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200 text-[10px] font-mono">
                      <div className="space-y-1">
                        <span className="text-slate-500 block">Размер (₽):</span>
                        <input
                          type="number"
                          value={promisedAmountInput}
                          onChange={(e) => setPromisedAmountInput(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-center font-bold text-slate-900"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-500 block">Когда ждем:</span>
                        <input
                          type="date"
                          value={promisedDateInput}
                          onChange={(e) => setPromisedDateInput(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-1.5 py-1 text-center text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Logistic Regression Prob block */}
                    <div className="p-3.5 bg-slate-50/50 rounded-lg border border-slate-200 space-y-2 text-[11px]">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <Sparkles size={12} className="text-amber-555" /> Вероятность оплаты PTP
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono ${
                          ptpProbabilityInfo.probability >= 70 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          ptpProbabilityInfo.probability >= 45 ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                          'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {ptpProbabilityInfo.probability}% {ptpProbabilityInfo.probability >= 70 ? 'Высокая' : ptpProbabilityInfo.probability >= 45 ? 'Средняя' : 'Низкая'}
                        </span>
                      </div>

                      {/* Bar indicator */}
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${
                            ptpProbabilityInfo.probability >= 70 ? 'bg-emerald-500' :
                            ptpProbabilityInfo.probability >= 45 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${ptpProbabilityInfo.probability}%` }}
                        />
                      </div>

                      <p className="text-[10px] text-slate-400 font-sans leading-normal">
                        Многофакторная <strong className="text-slate-600">Логистическая Регрессия</strong> рассчитывает вероятность возврата инвестиций во время разговора на базе параметров заемщика.
                      </p>

                      {/* Formula Drawer Toggle */}
                      <details className="mt-1">
                        <summary className="text-[9px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer list-none flex items-center gap-0.5 select-none font-mono uppercase tracking-wider">
                          Развернуть уравнения ML (LogReg)
                        </summary>
                        <div className="mt-2 p-2 bg-slate-950 text-slate-300 rounded font-mono text-[9px] space-y-1 overflow-x-auto leading-relaxed border border-slate-900">
                          <p className="border-b border-slate-800 pb-1 text-slate-400 uppercase tracking-widest text-[8px] font-bold">Параметры Logit уравнения:</p>
                          <div><span className="text-amber-400">b0 (Intercept)</span> = {ptpProbabilityInfo.formulaArgs?.b0}</div>
                          <div><span className="text-amber-400">b1 (Commit Ratio)</span> = {ptpProbabilityInfo.formulaArgs?.b1} × {ptpProbabilityInfo.formulaArgs?.ratio} = <span className="text-emerald-400">{ptpProbabilityInfo.formulaArgs?.term1}</span></div>
                          <div><span className="text-amber-400">b2 (Overdue Days)</span> = {ptpProbabilityInfo.formulaArgs?.b2} × {ptpProbabilityInfo.formulaArgs?.overdue} = <span className="text-emerald-400">{ptpProbabilityInfo.formulaArgs?.term2}</span></div>
                          <div><span className="text-amber-400">b3 (Days Delay)</span> = {ptpProbabilityInfo.formulaArgs?.b3} × {ptpProbabilityInfo.formulaArgs?.daysToPayment} = <span className="text-emerald-400">{ptpProbabilityInfo.formulaArgs?.term3}</span></div>
                          <div><span className="text-amber-400">b4 (Calls Count)</span> = {ptpProbabilityInfo.formulaArgs?.b4} × {ptpProbabilityInfo.formulaArgs?.prevContactsCount} = <span className="text-emerald-400">{ptpProbabilityInfo.formulaArgs?.term4}</span></div>
                          <div className="border-t border-slate-800 pt-1 mt-1 font-bold text-slate-100">Итоговый logit z = {ptpProbabilityInfo.formulaArgs?.z}</div>
                          <div className="text-slate-400">S-Shape Sigmoid: P(y=1) = 1 / (1 + e^-z)</div>
                        </div>
                      </details>
                    </div>
                  </div>
                )}

                {/* Text comment description */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase font-mono">Заметка / Комментарий:</label>
                  <textarea
                    rows={3}
                    value={callDescription}
                    onChange={(e) => setCallDescription(e.target.value)}
                    placeholder="Например: Пообещал оплатить остаток до понедельника. Просит не звонить родственникам..."
                    className="w-full border border-slate-200 bg-slate-50 py-1.5 px-2 rounded-lg font-sans text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-950 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer text-[10px] tracking-wider uppercase border border-slate-900 shadow-2xs"
                >
                  <BadgeCheck size={14} /> Записать звонок
                </button>
              </form>
            </div>

            {/* Interaction history panel events */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4 max-h-[220px] overflow-y-auto">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <MessageSquare className="text-slate-400" size={14} /> История контактов договора ({loggedInteractions[selectedDebtor.id]?.length || 0})
              </h4>

              <div className="space-y-3 pt-1">
                {(loggedInteractions[selectedDebtor.id] || []).map((log, i) => (
                  <div key={i} className="border-l-2 border-slate-200 pl-3 py-0.5 space-y-1 text-[11px] relative">
                    {/* Small timeline dot */}
                    <div className="absolute w-1.5 h-1.5 bg-slate-400 rounded-full -left-[4px] top-[4px]" />
                    
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>{log.date}</span>
                      <span className="text-slate-900 font-extrabold font-mono tracking-wider uppercase text-[9px]">{log.outcome}</span>
                    </div>
                    <p className="text-slate-650 font-sans leading-relaxed">{log.text}</p>
                  </div>
                ))}
                {(!loggedInteractions[selectedDebtor.id] || loggedInteractions[selectedDebtor.id].length === 0) && (
                  <p className="text-center text-[10px] text-slate-400 py-3 font-sans">Нет записанных звонков или заметок.</p>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-400 py-12 flex flex-col items-center gap-2">
            <ShieldAlert size={20} className="text-slate-300" />
            Выберите должника на воронке, чтобы вызвать панель телефонии и протестировать UX-механики фиксации звонков.
          </div>
        )}
      </div>
    </div>
  );
}
