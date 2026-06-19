import React, { useState, useMemo } from 'react';
import { TableInfo, FieldInfo } from '../types';
import { SCHEMA_TABLES } from '../data';
import { Database, Search, ArrowRight, Key, Info, ClipboardCopy, HardDrive } from 'lucide-react';

interface SchemaVisualizerProps {
  tables: TableInfo[];
}

export default function SchemaVisualizer({ tables }: SchemaVisualizerProps) {
  const [selectedTable, setSelectedTable] = useState<string>('Contract');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Filter tables based on query
  const filteredTables = useMemo(() => {
    if (!searchQuery) return tables;
    return tables.filter(
      (table) =>
        table.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        table.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        table.fields.some((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [tables, searchQuery]);

  const activeTable = useMemo(() => {
    return tables.find((t) => t.name === selectedTable) || tables[0];
  }, [tables, selectedTable]);

  // Generate copyable prisma code snippet
  const generatePrismaCode = (table: TableInfo) => {
    let fieldsStr = `model ${table.name} {\n`;
    table.fields.forEach((field) => {
      let typeStr = field.type;
      // Convert display types to Prisma types roughly
      if (typeStr.includes('UUID')) typeStr = 'String    @id @default(uuid())';
      else if (typeStr.includes('Enum')) typeStr = `${field.name.toUpperCase()}Enum`;
      else if (typeStr.includes('Decimal')) typeStr = 'Decimal   @db.Decimal(15, 2)';
      else if (typeStr.includes('DateTime')) typeStr = field.isNullable ? 'DateTime?' : 'DateTime  @default(now())';
      else if (typeStr.includes('Int')) typeStr = 'Int';
      else if (typeStr.includes('Boolean')) typeStr = 'Boolean   @default(true)';
      else if (typeStr.includes('String')) {
        if (field.isId) typeStr = 'String    @id @default(uuid())';
        else if (field.isUnique) typeStr = 'String    @unique';
        else if (field.isNullable) typeStr = 'String?';
        else typeStr = 'String';
      }

      const relationStr = field.isFk ? `\n  // Relations mapping to ${field.fkTable}\n` : '';
      fieldsStr += `${relationStr}  ${field.name.padEnd(16)} ${typeStr}\n`;
    });
    fieldsStr += '}';
    return fieldsStr;
  };

  const currentPrismaCode = useMemo(() => {
    if (!activeTable) return '';
    return generatePrismaCode(activeTable);
  }, [activeTable]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(activeTable.name);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Side selection column */}
      <div className="lg:col-span-4 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="text-slate-900" size={16} />
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">Таблицы базы данных</h3>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Схема реляционной БД PostgreSQL спроектирована под высокие нагрузки, содержит индексы полнотекстового поиска и отслеживание истории изменений.
        </p>

        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3">
            <Search size={13} className="text-slate-400" />
          </span>
          <input
            type="text"
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 bg-white"
            placeholder="Поиск таблиц или полей..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Tables list items */}
        <div className="space-y-1.5 max-h-[480px] overflow-y-auto">
          {filteredTables.map((table) => {
            const isSelected = selectedTable === table.name;
            const hasFk = table.fields.some((f) => f.isFk);
            return (
              <button
                key={table.name}
                onClick={() => setSelectedTable(table.name)}
                className={`w-full text-left p-3.5 rounded-lg border flex justify-between items-center transition-all ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 shadow-xs ring-1 ring-slate-900'
                    : 'border-slate-205 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-900">{table.name}</span>
                    {table.fields.some((f) => f.isPk) && (
                      <Key size={10} className="text-slate-500" />
                    )}
                  </div>
                  <p className="text-[10px] text-slate-550 line-clamp-1 mt-1 font-sans">{table.description}</p>
                </div>
                <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                  {table.fields.length} полей
                </span>
              </button>
            );
          })}
          {filteredTables.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-6">Таблицы не найдены</p>
          )}
        </div>
      </div>

      {/* Relations & structural details view */}
      <div className="lg:col-span-8 space-y-6">
        {activeTable && (
          <>
            {/* Table Core Info Card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-100 p-1.5 rounded text-slate-800">
                      <HardDrive size={15} />
                    </span>
                    <h3 className="text-md font-semibold text-slate-900 font-mono">{activeTable.name}</h3>
                  </div>
                  <p className="text-xs text-slate-500 leading-normal">{activeTable.description}</p>
                </div>

                <button
                  onClick={() => copyToClipboard(currentPrismaCode)}
                  className="px-3.5 py-1.5 rounded bg-slate-900 hover:bg-slate-950 text-white text-[10px] font-bold tracking-wider uppercase flex items-center gap-1.5 transition-all self-end sm:self-auto"
                >
                  <ClipboardCopy size={12} />
                  {copiedText === activeTable.name ? 'Скопировано!' : 'Prisma Schema'}
                </button>
              </div>

              {/* Related Tables mapping tags */}
              {activeTable.fields.some((f) => f.isFk) && (
                <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-205 flex flex-wrap gap-x-4 gap-y-2 items-center text-xs text-slate-700">
                  <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-slate-550">
                    <Info size={13} className="text-slate-400" /> Связи:
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {activeTable.fields
                      .filter((f) => f.isFk)
                      .map((field, i) => (
                        <div key={i} className="flex items-center gap-1 font-mono text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded shadow-2xs">
                          <span className="font-semibold text-slate-500">{field.name}</span>
                          <ArrowRight size={10} className="text-slate-400" />
                          <span className="text-slate-900 font-bold">{field.fkTable}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Fields Table view */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-bold uppercase tracking-wider text-slate-550 text-[10px]">
                      <th className="p-3 w-1/3">Имя поля / тип</th>
                      <th className="p-3 w-1/4">Свойства</th>
                      <th className="p-3 w-5/12">Назначение (Комментарий)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeTable.fields.map((field) => (
                      <tr key={field.name} className="hover:bg-slate-50/40 transition-all font-sans">
                        <td className="p-3">
                          <div className="flex items-center gap-1">
                            <span className="font-mono font-bold text-slate-900">{field.name}</span>
                            {field.isPk && <span className="text-[9px] bg-slate-100 border border-slate-250 text-slate-700 font-mono px-1 rounded font-semibold scale-90">PK</span>}
                            {field.isFk && <span className="text-[9px] bg-slate-50 border border-slate-200 text-slate-700 font-mono px-1 rounded font-semibold scale-90">FK</span>}
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 block mt-0.5">{field.type}</span>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-1 items-start text-[9px] font-mono">
                            {field.isUnique && <span className="bg-slate-50 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200">UNIQUE</span>}
                            {field.isNullable ? (
                              <span className="bg-slate-50 text-slate-400 px-1.5 py-0.5 rounded">NULLABLE</span>
                            ) : (
                              <span className="bg-slate-900 text-white px-1.5 py-0.5 rounded">NOT NULL</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-slate-650 leading-normal text-[11px]">
                          {field.comment || '—'}
                          {field.isFk && field.fkTable && (
                            <span className="block text-[10px] text-slate-500 font-mono mt-0.5">
                              Связывает запись с родителем из таблицы {field.fkTable}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Prisma Model Preview Block */}
            <div className="bg-slate-950 rounded-xl p-6 border border-slate-900 shadow-xs space-y-4 font-mono text-[11px]">
              <div className="flex justify-between items-center text-slate-400 border-b border-slate-800 pb-2.5">
                <span className="text-[10px] text-slate-200 font-bold flex items-center gap-1.5 uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-100" /> Prisma Schema Preview ({activeTable.name})
                </span>
                <span className="text-[9px] font-bold text-slate-500 tracking-wider">PostgreSQL Map</span>
              </div>
              <pre className="text-slate-300 overflow-x-auto max-h-[180px] leading-relaxed p-1">
                {currentPrismaCode}
              </pre>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
