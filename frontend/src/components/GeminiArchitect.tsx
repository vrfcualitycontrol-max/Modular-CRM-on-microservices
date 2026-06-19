import React, { useState } from 'react';
import { Shield, Send, Terminal, Key, Play, HelpCircle, HardDrive, HelpCircle as HelpIcon } from 'lucide-react';

export default function GeminiArchitect() {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: '### Рад приветствовать вас! 🗺️\n\nЯ ваш ИИ-архитектор по финтех-системам и Soft Collection взысканиям.\n\nЯ детально изучил предоставленное техническое задание для платформы **Soft Collection CRM**. Наш стек: **NestJS + Prisma ORM + PostgreSQL + Next.js (или React + Tailwind)**.\n\nВы можете задать мне любые технические или архитектурные вопросы, например:\n1. Как спроектировать индексы под 10,000+ должников для мгновенного поиска?\n2. Какова логика проверки неисполненных обещаний оплаты (PTP) по крону?\n3. Как ограничить права сотрудников на базе ролевой модели (RBAC)?\n\nЗадайте свой вопрос ниже или нажмите на одну из быстрых кнопок-заготовок!'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);

  const quickQuestions = [
    { label: 'Индексы PostgreSQL', query: 'Какие композитные индексы нужны для субсекундного поиска по 10 тыс. договоров и должников?' },
    { label: 'BullMQ Сценарий для PTP', query: 'Как настроить Scheduler/Крон-воркер для автоперевода неисполненных PTP в статус broken?' },
    { label: 'NestJS Guard для RBAC', query: 'Напиши пример NestJS Guard и кастомного декоратора для проверки роли сотрудника (RBAC)' }
  ];

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg = { role: 'user' as const, text };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      const res = await fetch('/api/expert-architect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text })
      });

      const data = await res.json();
      if (res.ok && data.text) {
        setMessages((prev) => [...prev, { role: 'assistant', text: data.text }]);
      } else {
        throw new Error(data.error || 'Ошибка ИИ-сервиса');
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `⚠️ **Ошибка обращения к серверному ИИ-агенту:**\n\n${err?.message || 'Не удалось связаться с сервером. Пожалуйста, убедитесь, что API ключ установлен в Secrets.'}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Safe manual renderer for Markdown to preserve UI cleanliness without extra NPM imports
  const renderMessageContent = (text: string) => {
    const lines = text.split('\n');
    let inCodeBlock = false;
    let codeContent: string[] = [];

    return lines.map((line, idx) => {
      // Check for code block boundary
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          inCodeBlock = false;
          const code = codeContent.join('\n');
          codeContent = [];
          return (
            <div key={idx} className="my-3 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 font-mono text-[10px] sm:text-[11px] text-emerald-400 p-4 shadow-sm scrollbar-thin">
              <div className="flex justify-between text-[9px] text-slate-500 pb-2 mb-2 border-b border-slate-900 font-sans uppercase font-bold tracking-wider">
                <span>Code block / SQL Snippet</span>
                <span>NestJS + PostgreSQL</span>
              </div>
              <pre className="overflow-x-auto leading-normal whitespace-pre">{code}</pre>
            </div>
          );
        } else {
          inCodeBlock = true;
          return null;
        }
      }

      if (inCodeBlock) {
        codeContent.push(line);
        return null;
      }

      // Format Headers
      if (line.startsWith('### ')) {
        return <h4 key={idx} className="text-sm font-bold text-slate-800 mt-4 mb-2 flex items-center gap-1.5">{line.replace('### ', '')}</h4>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={idx} className="text-md font-bold text-slate-900 mt-5 mb-2.5 border-b border-slate-100 pb-1">{line.replace('## ', '')}</h3>;
      }
      if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
        return <p key={idx} className="text-xs text-slate-700 ml-4 pl-1 my-1.5 leading-relaxed list-decimal font-semibold">{line}</p>;
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return <li key={idx} className="text-xs text-slate-600 ml-6 pl-1 my-1 list-disc list-item leading-relaxed">{line.substring(2)}</li>;
      }

      // Bold formatter **text**
      let elements: React.ReactNode[] = [];
      let lastIndex = 0;
      const regex = /\*\*(.*?)\*\*/g;
      let match;

      while ((match = regex.exec(line)) !== null) {
        // Add preceding text
        if (match.index > lastIndex) {
          elements.push(line.substring(lastIndex, match.index));
        }
        // Add bold element
        elements.push(<strong key={match.index} className="font-bold text-semibold text-slate-900">{match[1]}</strong>);
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < line.length) {
        elements.push(line.substring(lastIndex));
      }

      return (
        <p key={idx} className="text-xs text-slate-600 leading-relaxed my-1.5 font-sans min-h-[0.5rem]">
          {elements.length > 0 ? elements : line}
        </p>
      );
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[640px]">
      {/* Side: Fast Technical Prompts */}
      <div className="lg:col-span-4 space-y-4 h-full flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="text-blue-600 animate-pulse" size={18} />
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-1.5">
              ИИ-Архитектор Консультант
            </h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Задавайте вопросы по схеме данных, кронам, фильтрации долгов или интеграциям. ИИ анализирует техническую проектную спецификацию Soft Collection в реальном времени.
          </p>

          <div className="space-y-2.5">
            <span className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase font-mono">
              Быстрые вопросы ИИ:
            </span>
            {quickQuestions.map((qq) => (
              <button
                key={qq.label}
                disabled={loading}
                onClick={() => handleSendMessage(qq.query)}
                className="w-full text-left p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-500 hover:bg-blue-50/10 text-xs font-medium text-slate-700 transition-all flex items-start gap-2 disabled:opacity-50"
              >
                <HelpIcon size={14} className="text-blue-500 mt-0.5 shrink-0" />
                <span>{qq.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Security / key notification card */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[11px] text-slate-500 space-y-2 leading-relaxed">
          <div className="flex items-center gap-1.5 font-bold text-slate-700 font-sans">
            <Key size={13} className="text-blue-500" /> API Учетные секреты:
          </div>
          <p>
            Этот ИИ-помощник использует переменную <code className="font-mono text-[9px] bg-slate-200 text-slate-600 px-1 rounded">GEMINI_API_KEY</code>, настроенную в меню секретов. В отсутствие ключа предоставляются готовые шаблоны миграций.
          </p>
        </div>
      </div>

      {/* Main chat box */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-full overflow-hidden">
        {/* Chat header */}
        <div className="border-b border-slate-100 p-4 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-bold text-xs text-slate-700">ИИ Консультация по архитектуре</span>
          </div>
          <span className="font-mono text-[10px] text-slate-400">gemini-3.5-flash</span>
        </div>

        {/* Message feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => {
            const isAss = msg.role === 'assistant';
            return (
              <div
                key={idx}
                className={`flex gap-3 justify-start max-w-[85%] ${isAss ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
              >
                {/* Visual Avatar */}
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isAss ? 'bg-blue-100 text-blue-600' : 'bg-slate-900 text-slate-100 font-bold text-xs'
                  }`}
                >
                  {isAss ? '🤖' : 'DEV'}
                </div>

                {/* Message Bubble */}
                <div
                  className={`p-3.5 rounded-2xl ${
                    isAss ? 'bg-slate-50 border border-slate-150 text-slate-800' : 'bg-blue-600 text-white'
                  }`}
                >
                  {isAss ? (
                    <div className="space-y-1">{renderMessageContent(msg.text)}</div>
                  ) : (
                    <p className="text-xs font-medium leading-relaxed font-sans">{msg.text}</p>
                  )}
                </div>
              </div>
            );
          })}
          {loading && (
            <div className="flex gap-3 justify-start mr-auto max-w-[85%] animate-pulse">
              <div className="w-7 h-7 rounded-lg bg-blue-100/50 text-blue-600/50 flex items-center justify-center">
                🤖
              </div>
              <div className="p-4 bg-slate-50 border border-slate-150 text-slate-400 text-xs rounded-2xl flex items-center gap-2">
                <span className="animate-spin text-blue-500">⏳</span> ИИ-агент проектирует архитектуру...
              </div>
            </div>
          )}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputValue);
          }}
          className="p-3 border-t border-slate-100 bg-slate-50/40 flex gap-2"
        >
          <input
            type="text"
            className="flex-1 bg-white border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded-xl px-4 py-2 text-xs font-sans"
            placeholder="Спросите: Как рассчитать PTP Fulfillment? Напиши миграцию для Payment..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-xs"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
