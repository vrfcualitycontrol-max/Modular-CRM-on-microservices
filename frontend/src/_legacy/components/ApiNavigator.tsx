import React, { useState, useMemo } from 'react';
import { ModuleInfo, EndpointInfo } from '../types';
import { MODULES_DATA } from '../data';
import { Terminal, Shield, ExternalLink, Play, CheckCircle2, AlertOctagon } from 'lucide-react';

interface ApiNavigatorProps {
  modules: ModuleInfo[];
}

export default function ApiNavigator({ modules }: ApiNavigatorProps) {
  const [activeModuleId, setActiveModuleId] = useState<string>('debtors');
  const [activeEndpointKey, setActiveEndpointKey] = useState<string>('GET-/api/debtors');
  const [simulatedExecuting, setSimulatedExecuting] = useState<boolean>(false);
  const [simulatedResponse, setSimulatedResponse] = useState<string | null>(null);

  const activeModule = useMemo(() => {
    return modules.find((m) => m.id === activeModuleId) || modules[0];
  }, [modules, activeModuleId]);

  const activeEndpoint = useMemo(() => {
    if (!activeModule) return null;
    return activeModule.endpoints.find((e) => `${e.method}-${e.path}` === activeEndpointKey) || activeModule.endpoints[0];
  }, [activeModule, activeEndpointKey]);

  // Set default endpoint on module change
  const handleModuleChange = (moduleId: string) => {
    setActiveModuleId(moduleId);
    const mod = modules.find((m) => m.id === moduleId);
    if (mod && mod.endpoints.length > 0) {
      setActiveEndpointKey(`${mod.endpoints[0].method}-${mod.endpoints[0].path}`);
    } else {
      setActiveEndpointKey('');
    }
    setSimulatedResponse(null);
  };

  const getMethodBadge = (method: EndpointInfo['method']) => {
    switch (method) {
      case 'GET':
        return <span className="font-mono text-[10px] font-bold bg-slate-50 text-slate-800 px-2 py-0.5 rounded border border-slate-250">GET</span>;
      case 'POST':
        return <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-900 px-2 py-0.5 rounded border border-slate-350">POST</span>;
      case 'PATCH':
        return <span className="font-mono text-[10px] font-bold bg-slate-50 text-slate-700 px-2 py-0.5 rounded border border-slate-200">PATCH</span>;
      case 'DELETE':
        return <span className="font-mono text-[10px] font-bold bg-slate-50 text-red-700 px-2 py-0.5 rounded border border-red-200">DELETE</span>;
      default:
        return <span className="font-mono text-[10px] font-bold bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200">{method}</span>;
    }
  };

  const handleSimulateCall = () => {
    if (!activeEndpoint) return;
    setSimulatedExecuting(true);
    setSimulatedResponse(null);

    // Dynamic responses simulation based on endpoint paths
    setTimeout(() => {
      let mockRes = {};
      const path = activeEndpoint.path;

      if (path === '/api/auth/login') {
        mockRes = {
          success: true,
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjFhMmIzYyIsImVtYWlsIjoiY29sbGVjdG9yQGNybS5jb20iLCJyb2xlIjoiY29sbGVjdG9yIn0',
          refreshToken: 'refresh_cookie_issued',
          expiresIn: 900,
          user: { id: 'usr-1029', email: 'collector@softcollection.ru', firstName: 'Тимур', lastName: 'Султанов', role: 'collector' }
        };
      } else if (path === '/api/debtors') {
        mockRes = {
          success: true,
          count: 512,
          page: 1,
          limit: 10,
          data: [
            { id: 'deb-1', firstName: 'Пётр', lastName: 'Иванов', phone: '+79112345678', debtAmount: 120000, remainingAmount: 95000, status: 'active' },
            { id: 'deb-2', firstName: 'Ольга', lastName: 'Александрова', phone: '+79039876543', debtAmount: 45000, remainingAmount: 45000, status: 'active' }
          ]
        };
      } else if (path.includes('/api/debtors/import')) {
        mockRes = {
          success: true,
          processedRows: 1240,
          createdRecords: 1195,
          updatedRecords: 45,
          duplicateSkipped: 0,
          durationMs: 785
        };
      } else if (path === '/api/pipeline/move') {
        mockRes = {
          success: true,
          message: 'Договор Д-401129-25 успешно перемещен на этап negotiation (Переговоры)',
          contractId: 'con-401',
          sourceStageId: 'new',
          targetStageId: 'negotiation',
          transitionLogged: true
        };
      } else if (path === '/api/ptp') {
        mockRes = {
          success: true,
          id: 'ptp-9011',
          contractId: 'con-882',
          promisedAmount: 15000,
          promisedDate: '2026-06-15T00:00:00.000Z',
          status: 'pending',
          createdBy: 'usr-102',
          createdAt: new Date().toISOString()
        };
      } else {
        mockRes = {
          status: 200,
          message: 'Simulated API endpoint action completed successfully',
          data: {
            endpoint: activeEndpoint.path,
            method: activeEndpoint.method,
            timestamp: new Date().toISOString(),
            payloadDemo: activeEndpoint.responseBody ? JSON.parse(activeEndpoint.responseBody) : 'General status ok'
          }
        };
      }

      setSimulatedResponse(JSON.stringify(mockRes, null, 2));
      setSimulatedExecuting(false);
    }, 800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Side menu selection */}
      <div className="lg:col-span-4 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="text-slate-900" size={16} />
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">Каталог REST API</h3>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Справочник NestJS роутов. Серверная архитектура Soft Collection CRM использует валидацию DTO силами class-validator и кастомные декораторы авторизации.
        </p>

        {/* List of modules */}
        <div className="space-y-1.5 max-h-[480px] overflow-y-auto">
          {modules.map((mod) => {
            const isSelected = activeModuleId === mod.id;
            return (
              <button
                key={mod.id}
                onClick={() => handleModuleChange(mod.id)}
                className={`w-full text-left p-4 rounded-xl border flex flex-col transition-all ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-250 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className="font-semibold text-xs text-slate-800">{mod.name}</span>
                  <span className="text-[9px] font-bold font-mono tracking-wider uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                    {mod.endpoints.length} роутов
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5 text-left line-clamp-1 font-mono">
                  {mod.techStack.join(', ')}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Endpoint Navigator */}
      <div className="lg:col-span-8 space-y-6">
        {activeModule && (
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
            {/* Module core headers */}
            <div className="border-b border-slate-100 pb-4">
              <span className="text-[9px] font-bold font-mono text-slate-600 bg-slate-100 border border-slate-205 px-2 py-0.5 rounded tracking-widest uppercase">
                Спецификация {activeModule.id.toUpperCase()} модуля
              </span>
              <h3 className="text-base font-semibold text-slate-900 mt-2.5">{activeModule.name}</h3>
              <p className="text-xs text-slate-500 leading-normal mt-1">{activeModule.description}</p>
            </div>

            {/* Endpoints listing cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeModule.endpoints.map((endpoint) => {
                const endpointKey = `${endpoint.method}-${endpoint.path}`;
                const isActive = activeEndpointKey === endpointKey;
                return (
                  <div
                    key={endpointKey}
                    onClick={() => {
                      setActiveEndpointKey(endpointKey);
                      setSimulatedResponse(null);
                    }}
                    className={`p-4 rounded-lg border cursor-pointer text-left transition-all ${
                      isActive
                        ? 'border-slate-900 bg-slate-50/70 shadow-xs ring-1 ring-slate-950'
                        : 'border-slate-150 bg-white hover:border-slate-250 hover:bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {getMethodBadge(endpoint.method)}
                      <span className="font-mono text-[10px] font-bold text-slate-700 truncate">{endpoint.path}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                      {endpoint.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Simulated Playground Console */}
            {activeEndpoint && (
              <div className="border border-slate-200 rounded-lg p-5 bg-slate-50 space-y-4">
                <div className="flex justify-between items-center pb-2.5 border-b border-slate-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 font-mono">
                    <Terminal size={14} className="text-slate-500" /> API Test Console
                  </span>
                  <button
                    disabled={simulatedExecuting}
                    onClick={handleSimulateCall}
                    className="bg-slate-900 hover:bg-slate-950 disabled:opacity-50 text-white rounded text-[10px] font-bold tracking-wider uppercase px-3 py-1.5 flex items-center gap-1.5 transition-all cursor-pointer border border-slate-900 shadow-2xs"
                  >
                    <Play size={10} /> {simulatedExecuting ? 'Запрос...' : 'Выполнить тест'}
                  </button>
                </div>

                {/* Submitting context and bodies */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                  {/* Left: Request properties */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase">REQUEST</span>
                    <div className="bg-white border border-slate-200 p-3 leading-relaxed text-slate-700 text-[10px] rounded">
                      <span className="font-bold text-slate-900">{activeEndpoint.method}</span> {activeEndpoint.path}
                      {activeEndpoint.requestBody ? (
                        <div className="mt-2.5 space-y-1">
                          <span className="text-[9px] text-slate-400 block font-bold tracking-wider uppercase font-sans">Тело запроса (JSON):</span>
                          <pre className="text-slate-800 bg-slate-50 p-2.5 rounded border border-slate-200 overflow-x-auto whitespace-pre-wrap">
                            {activeEndpoint.requestBody}
                          </pre>
                        </div>
                      ) : (
                        <div className="mt-2 text-slate-400 font-sans">Запрос не требует передачи тела (Body)</div>
                      )}
                    </div>
                  </div>

                  {/* Right: Response Console */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase">
                      RESPONSE PLAYGROUND
                    </span>
                    <div className="bg-slate-950 border border-slate-900 rounded p-3 min-h-[90px] text-slate-200 overflow-x-auto text-[10px] leading-relaxed relative">
                      {simulatedExecuting && (
                        <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center text-slate-300 font-sans text-xs">
                          <span className="animate-spin mr-2">⏳</span> Выполнение REST вызова к NestJS...
                        </div>
                      )}
                      {simulatedResponse ? (
                        <pre className="whitespace-pre-wrap font-mono text-slate-100">{simulatedResponse}</pre>
                      ) : (
                        <span className="text-slate-500 font-sans">
                          Нажмите кнопку "Выполнить тест", чтобы симулировать отправку HTTP-запроса к серверу и получить ответ.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
