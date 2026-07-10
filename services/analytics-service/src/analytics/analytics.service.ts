import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboard() {
    try {
      // 1. totalDebt
      const totalDebtResult = await this.prisma.$queryRaw<any[]>`
        SELECT COALESCE(SUM(total_amount), 0)::float as val FROM debtors.contracts
      `;
      const totalDebt = totalDebtResult[0]?.val || 0;

      // 2. collectedThisMonth
      const collectedThisMonthResult = await this.prisma.$queryRaw<any[]>`
        SELECT COALESCE(SUM(amount), 0)::float as val 
        FROM ptp.payments 
        WHERE payment_date >= date_trunc('month', NOW())
      `;
      const collectedThisMonth = collectedThisMonthResult[0]?.val || 0;

      // 3. collectedLastMonth
      const collectedLastMonthResult = await this.prisma.$queryRaw<any[]>`
        SELECT COALESCE(SUM(amount), 0)::float as val 
        FROM ptp.payments 
        WHERE payment_date >= date_trunc('month', NOW() - interval '1 month')
          AND payment_date < date_trunc('month', NOW())
      `;
      const collectedLastMonth = collectedLastMonthResult[0]?.val || 0;

      // 4. totalCollected (for rate calculation)
      const totalCollectedResult = await this.prisma.$queryRaw<any[]>`
        SELECT COALESCE(SUM(amount), 0)::float as val FROM ptp.payments
      `;
      const totalCollected = totalCollectedResult[0]?.val || 0;
      const collectionRate = totalDebt > 0 ? (totalCollected / totalDebt) * 100 : 0;

      // 5. activeDebtors
      const activeDebtorsResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val FROM debtors.debtors WHERE deleted_at IS NULL
      `;
      const activeDebtors = activeDebtorsResult[0]?.val || 0;

      // 6. activeContracts
      const activeContractsResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val FROM debtors.contracts WHERE remaining_amount > 0
      `;
      const activeContracts = activeContractsResult[0]?.val || 0;

      // 7. ptpThisMonth
      const ptpThisMonthResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val 
        FROM ptp.ptp_records 
        WHERE promised_date >= date_trunc('month', NOW())
      `;
      const ptpThisMonth = ptpThisMonthResult[0]?.val || 0;

      // 8. ptpKeptRate
      const ptpStatsResult = await this.prisma.$queryRaw<any[]>`
        SELECT 
          COUNT(CASE WHEN status = 'FULFILLED' THEN 1 END)::float as fulfilled,
          COUNT(CASE WHEN status IN ('FULFILLED', 'PARTIAL', 'BROKEN') THEN 1 END)::float as closed
        FROM ptp.ptp_records
      `;
      const fulfilledPtp = ptpStatsResult[0]?.fulfilled || 0;
      const closedPtp = ptpStatsResult[0]?.closed || 0;
      const ptpKeptRate = closedPtp > 0 ? (fulfilledPtp / closedPtp) * 100 : 0;

      // 9. tasksToday
      const tasksTodayResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val 
        FROM tasks.tasks 
        WHERE due_date >= date_trunc('day', NOW()) 
          AND due_date < date_trunc('day', NOW() + interval '1 day')
      `;
      const tasksToday = tasksTodayResult[0]?.val || 0;

      // 10. overdueTasksCount
      const overdueTasksCountResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val 
        FROM tasks.tasks 
        WHERE status = 'OVERDUE' OR (status != 'COMPLETED' AND due_date < NOW())
      `;
      const overdueTasksCount = overdueTasksCountResult[0]?.val || 0;

      // 11. newDebtorsThisMonth
      const newDebtorsThisMonthResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val 
        FROM debtors.debtors 
        WHERE created_at >= date_trunc('month', NOW()) AND deleted_at IS NULL
      `;
      const newDebtorsThisMonth = newDebtorsThisMonthResult[0]?.val || 0;

      // 12. interactionsToday
      const interactionsTodayResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as val 
        FROM interactions.interactions 
        WHERE created_at >= date_trunc('day', NOW())
      `;
      const interactionsToday = interactionsTodayResult[0]?.val || 0;

      return {
        totalDebt: Math.round(totalDebt * 100) / 100,
        collectedThisMonth: Math.round(collectedThisMonth * 100) / 100,
        collectedLastMonth: Math.round(collectedLastMonth * 100) / 100,
        collectionRate: Math.round(collectionRate * 100) / 100,
        activeDebtors,
        activeContracts,
        ptpThisMonth,
        ptpKeptRate: Math.round(ptpKeptRate * 100) / 100,
        tasksToday,
        overdueTasksCount,
        newDebtorsThisMonth,
        interactionsToday,
      };
    } catch (e) {
      console.error('Error fetching dashboard analytics:', e);
      throw new InternalServerErrorException('Ошибка при расчете сводных KPI: ' + e.message);
    }
  }

  async getCollectionRate(period: string = 'monthly') {
    try {
      let query = ``;
      if (period === 'daily') {
        query = `
          SELECT to_char(payment_date, 'YYYY-MM-DD') as label, SUM(amount)::float as collected 
          FROM ptp.payments 
          GROUP BY 1 ORDER BY 1 DESC LIMIT 30
        `;
      } else {
        // default: monthly
        query = `
          SELECT to_char(payment_date, 'YYYY-MM') as label, SUM(amount)::float as collected 
          FROM ptp.payments 
          GROUP BY 1 ORDER BY 1 DESC LIMIT 12
        `;
      }

      const rows = await this.prisma.$queryRawUnsafe<any[]>(query);
      return rows.map(r => ({
        date: r.label,
        value: r.collected || 0,
        label: r.label,
      }));
    } catch (e) {
      console.error('Error fetching collection rate:', e);
      throw new InternalServerErrorException('Ошибка при расчете динамики сборов: ' + e.message);
    }
  }

  async getPtpFulfillment() {
    try {
      const countsResult = await this.prisma.$queryRaw<any[]>`
        SELECT 
          COUNT(CASE WHEN status = 'FULFILLED' THEN 1 END)::int as fulfilled,
          COUNT(CASE WHEN status = 'PARTIAL' THEN 1 END)::int as partial,
          COUNT(CASE WHEN status = 'BROKEN' THEN 1 END)::int as broken,
          COUNT(CASE WHEN status = 'PENDING' THEN 1 END)::int as pending
        FROM ptp.ptp_records
      `;

      const fulfilled = countsResult[0]?.fulfilled || 0;
      const partial = countsResult[0]?.partial || 0;
      const broken = countsResult[0]?.broken || 0;
      const pending = countsResult[0]?.pending || 0;

      const totalClosed = fulfilled + partial + broken;
      const ptpFulfillmentRate = totalClosed > 0 ? ((fulfilled + partial) / totalClosed) * 100 : 0;

      return {
        fulfilled,
        partial,
        broken,
        pending,
        totalClosed,
        fulfillmentRate: Math.round(ptpFulfillmentRate * 100) / 100,
      };
    } catch (e) {
      console.error('Error fetching PTP fulfillment rate:', e);
      throw new InternalServerErrorException('Ошибка при расчете PTP Fulfillment Rate: ' + e.message);
    }
  }

  async getCollectorActivity() {
    try {
      // 1. Получаем список всех коллекторов
      const collectors = await this.prisma.$queryRaw<any[]>`
        SELECT id, email, first_name as "firstName", last_name as "lastName"
        FROM auth.users
        WHERE role = 'COLLECTOR' AND is_active = true
      `;

      // 2. Получаем метрики активности
      const callCounts = await this.prisma.$queryRaw<any[]>`
        SELECT user_id, COUNT(*)::int as count 
        FROM interactions.interactions 
        WHERE type = 'CALL' 
        GROUP BY user_id
      `;

      const completedTasks = await this.prisma.$queryRaw<any[]>`
        SELECT assigned_to_id as user_id, COUNT(*)::int as count 
        FROM tasks.tasks 
        WHERE status = 'COMPLETED' 
        GROUP BY assigned_to_id
      `;

      const ptpsSecured = await this.prisma.$queryRaw<any[]>`
        SELECT created_by_id as user_id, COUNT(*)::int as count 
        FROM ptp.ptp_records 
        GROUP BY created_by_id
      `;

      const collectedAmount = await this.prisma.$queryRaw<any[]>`
        SELECT c.assigned_to_id as user_id, SUM(p.amount)::float as count 
        FROM ptp.payments p
        JOIN debtors.contracts c ON p.contract_id = c.id
        WHERE c.assigned_to_id IS NOT NULL
        GROUP BY c.assigned_to_id
      `;

      // 3. Сопоставляем в JS
      const callsMap = new Map(callCounts.map(c => [c.user_id, c.count]));
      const tasksMap = new Map(completedTasks.map(t => [t.user_id, t.count]));
      const ptpsMap = new Map(ptpsSecured.map(p => [p.user_id, p.count]));
      const amountMap = new Map(collectedAmount.map(a => [a.user_id, a.count]));

      return collectors.map(col => {
        const id = col.id;
        return {
          collectorId: id,
          email: col.email,
          fullName: `${col.lastName || ''} ${col.firstName || ''}`.trim(),
          callsMade: callsMap.get(id) || 0,
          tasksCompleted: tasksMap.get(id) || 0,
          ptpSecured: ptpsMap.get(id) || 0,
          collectedAmount: amountMap.get(id) || 0,
        };
      });
    } catch (e) {
      console.error('Error fetching collector activity:', e);
      throw new InternalServerErrorException('Ошибка при расчете активности коллекторов: ' + e.message);
    }
  }

  async getPipelineConversion() {
    try {
      const rows = await this.prisma.$queryRaw<any[]>`
        SELECT 
          ps.name as "stageName", 
          COUNT(cp.contract_id)::int as count,
          COALESCE(SUM(c.remaining_amount), 0)::float as "totalDebt"
        FROM pipeline.pipeline_stages ps 
        LEFT JOIN pipeline.contract_pipelines cp ON ps.id = cp.stage_id 
        LEFT JOIN debtors.contracts c ON cp.contract_id = c.id
        GROUP BY ps.name, ps.order 
        ORDER BY ps.order
      `;

      const colors: Record<string, string> = {
        'New': '#3b82f6',
        'Contacted': '#f59e0b',
        'PTP': '#10b981',
        'Broken': '#ef4444',
        'Legal': '#8b5cf6',
        'Closed': '#6b7280'
      };

      return rows.map(r => ({
        stageName: r.stageName,
        stageColor: colors[r.stageName] || '#94a3b8',
        count: r.count || 0,
        totalDebt: r.totalDebt || 0,
      }));
    } catch (e) {
      console.error('Error fetching pipeline conversion:', e);
      throw new InternalServerErrorException('Ошибка при расчете конверсии воронки: ' + e.message);
    }
  }

  async getInteractionStats(filters: any = {}) {
    try {
      const rawStats = await this.prisma.$queryRaw<any[]>`
        SELECT type, direction, status, COUNT(*)::int as count
        FROM interactions.interactions
        GROUP BY type, direction, status
      `;

      let callOutboundTotal = 0;
      let callOutboundAnswered = 0;
      let callInboundTotal = 0;
      let callInboundAnswered = 0;
      let smsTotal = 0;
      let emailTotal = 0;
      let meetingTotal = 0;
      let letterTotal = 0;

      for (const row of rawStats) {
        const type = row.type;
        const dir = row.direction;
        const status = row.status;
        const cnt = row.count;

        if (type === 'CALL') {
          if (dir === 'OUTBOUND') {
            callOutboundTotal += cnt;
            if (status === 'ANSWERED') {
              callOutboundAnswered += cnt;
            }
          } else {
            callInboundTotal += cnt;
            if (status === 'ANSWERED') {
              callInboundAnswered += cnt;
            }
          }
        } else if (type === 'SMS') {
          smsTotal += cnt;
        } else if (type === 'EMAIL') {
          emailTotal += cnt;
        } else if (type === 'MEET') {
          meetingTotal += cnt;
        } else {
          letterTotal += cnt;
        }
      }

      return [
        {
          type: 'call_outbound',
          count: callOutboundTotal,
          successRate: callOutboundTotal > 0 ? Math.round((callOutboundAnswered / callOutboundTotal) * 100) : 0,
        },
        {
          type: 'call_inbound',
          count: callInboundTotal,
          successRate: callInboundTotal > 0 ? Math.round((callInboundAnswered / callInboundTotal) * 100) : 0,
        },
        {
          type: 'sms',
          count: smsTotal,
          successRate: 100,
        },
        {
          type: 'email',
          count: emailTotal,
          successRate: 100,
        },
        {
          type: 'meeting',
          count: meetingTotal,
          successRate: 100,
        },
        {
          type: 'letter',
          count: letterTotal,
          successRate: 100,
        },
      ];
    } catch (e) {
      console.error('Error fetching interaction stats:', e);
      throw new InternalServerErrorException('Ошибка при расчете статистики взаимодействий: ' + e.message);
    }
  }

  async getOverdueAging() {
    try {
      const result = await this.prisma.$queryRaw<any[]>`
        WITH contract_overdue AS (
          SELECT 
            c.id as contract_id,
            COALESCE(
              EXTRACT(DAY FROM NOW() - MIN(p.promised_date)), 
              0
            )::int as days_overdue
          FROM debtors.contracts c
          LEFT JOIN ptp.ptp_records p ON c.id = p.contract_id AND p.status = 'BROKEN'
          WHERE c.remaining_amount > 0
          GROUP BY c.id
        )
        SELECT 
          COUNT(CASE WHEN days_overdue = 0 THEN 1 END)::int as active_or_no_overdue,
          COUNT(CASE WHEN days_overdue >= 1 AND days_overdue <= 30 THEN 1 END)::int as bucket_1_30,
          COUNT(CASE WHEN days_overdue >= 31 AND days_overdue <= 90 THEN 1 END)::int as bucket_31_90,
          COUNT(CASE WHEN days_overdue >= 91 AND days_overdue <= 180 THEN 1 END)::int as bucket_91_180,
          COUNT(CASE WHEN days_overdue > 180 THEN 1 END)::int as bucket_180_plus
        FROM contract_overdue
      `;

      const r = result[0];
      return [
        { bucket: 'No Overdue / Active PTP', count: r?.active_or_no_overdue || 0 },
        { bucket: '1-30 Days', count: r?.bucket_1_30 || 0 },
        { bucket: '31-90 Days', count: r?.bucket_31_90 || 0 },
        { bucket: '91-180 Days', count: r?.bucket_91_180 || 0 },
        { bucket: '180+ Days', count: r?.bucket_180_plus || 0 },
      ];
    } catch (e) {
      console.error('Error fetching overdue aging buckets:', e);
      throw new InternalServerErrorException('Ошибка при расчете бакетов старения: ' + e.message);
    }
  }

  async exportToExcel(res: Response) {
    try {
      const dashboard = await this.getDashboard();
      const ptpFulfillment = await this.getPtpFulfillment();
      const pipeline = await this.getPipelineConversion();
      const collectorActivity = await this.getCollectorActivity();
      const aging = await this.getOverdueAging();

      const workbook = new ExcelJS.Workbook();
      
      // 1. Лист "Сводный отчет"
      const summarySheet = workbook.addWorksheet('Сводные KPI');
      summarySheet.columns = [
        { header: 'Показатель KPI', key: 'metric', width: 35 },
        { header: 'Значение', key: 'value', width: 25 },
      ];

      summarySheet.addRow({ metric: 'Всего должников в базе', value: dashboard.totalDebtors });
      summarySheet.addRow({ metric: 'Всего договоров', value: dashboard.totalContracts });
      summarySheet.addRow({ metric: 'Общая сумма долга', value: `${dashboard.totalDebt} руб.` });
      summarySheet.addRow({ metric: 'Общий остаток долга', value: `${dashboard.remainingDebt} руб.` });
      summarySheet.addRow({ metric: 'Всего фактически взыскано', value: `${dashboard.collectedAmount} руб.` });
      summarySheet.addRow({ metric: 'Процент взыскания (Collection Rate)', value: `${dashboard.collectionRate}%` });
      summarySheet.addRow({ metric: 'Активные обещания платежа (PENDING PTP)', value: dashboard.activePtp });
      summarySheet.addRow({ metric: 'Нарушенные обещания платежа (BROKEN PTP)', value: dashboard.overduePtp });
      summarySheet.addRow({ metric: 'Процент выполнения PTP (Fulfillment Rate)', value: `${ptpFulfillment.fulfillmentRate}%` });

      summarySheet.getRow(1).font = { bold: true };
      summarySheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // 2. Лист "Активность коллекторов"
      const collectorSheet = workbook.addWorksheet('Активность коллекторов');
      collectorSheet.columns = [
        { header: 'ФИО Коллектора', key: 'fullName', width: 30 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Сделано звонков', key: 'callsMade', width: 20 },
        { header: 'Задач выполнено', key: 'tasksCompleted', width: 20 },
        { header: 'Получено PTP', key: 'ptpSecured', width: 20 },
        { header: 'Сумма сборов', key: 'collectedAmount', width: 20 },
      ];

      for (const col of collectorActivity) {
        collectorSheet.addRow(col);
      }
      collectorSheet.getRow(1).font = { bold: true };
      collectorSheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // 3. Лист "Распределение воронки"
      const pipelineSheet = workbook.addWorksheet('Воронка взыскания');
      pipelineSheet.columns = [
        { header: 'Этап воронки', key: 'stageName', width: 25 },
        { header: 'Количество договоров', key: 'count', width: 25 },
      ];
      for (const stage of pipeline) {
        pipelineSheet.addRow(stage);
      }
      pipelineSheet.getRow(1).font = { bold: true };
      pipelineSheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // 4. Лист "Старение просрочки"
      const agingSheet = workbook.addWorksheet('Старение просрочки');
      agingSheet.columns = [
        { header: 'Интервал просрочки (Aging bucket)', key: 'bucket', width: 35 },
        { header: 'Количество договоров', key: 'count', width: 25 },
      ];
      for (const bucket of aging) {
        agingSheet.addRow(bucket);
      }
      agingSheet.getRow(1).font = { bold: true };
      agingSheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename=' + 'analytics_report.xlsx',
      );

      await workbook.xlsx.write(res);
      res.end();
    } catch (e) {
      console.error('Error exporting analytics to Excel:', e);
      throw new InternalServerErrorException('Ошибка экспорта отчета: ' + e.message);
    }
  }

  async exportDebtorsToExcel(res: Response) {
    try {
      const debtors = await this.prisma.$queryRaw<any[]>`
        SELECT 
          d.id,
          d.first_name as "firstName",
          d.last_name as "lastName",
          d.middle_name as "middleName",
          d.phone,
          d.email,
          d.passport_series as "passportSeries",
          d.passport_number as "passportNumber",
          d.birth_date as "birthDate",
          d.registration_address as "registrationAddress",
          d.actual_address as "actualAddress",
          COALESCE(SUM(c.total_amount), 0)::float as "totalDebt",
          COALESCE(SUM(c.remaining_amount), 0)::float as "remainingDebt",
          COUNT(c.id)::int as "contractsCount"
        FROM debtors.debtors d
        LEFT JOIN debtors.contracts c ON d.id = c.debtor_id
        WHERE d.deleted_at IS NULL
        GROUP BY d.id
        ORDER BY d.last_name, d.first_name
      `;

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Должники');

      sheet.columns = [
        { header: 'ФИО должника', key: 'fullName', width: 35 },
        { header: 'Телефон', key: 'phone', width: 20 },
        { header: 'Email', key: 'email', width: 25 },
        { header: 'Паспорт (серия)', key: 'passportSeries', width: 15 },
        { header: 'Паспорт (номер)', key: 'passportNumber', width: 15 },
        { header: 'Дата рождения', key: 'birthDate', width: 18 },
        { header: 'Адрес регистрации', key: 'registrationAddress', width: 35 },
        { header: 'Фактический адрес', key: 'actualAddress', width: 35 },
        { header: 'Кол-во договоров', key: 'contractsCount', width: 18 },
        { header: 'Сумма долга', key: 'totalDebt', width: 20 },
        { header: 'Остаток долга', key: 'remainingDebt', width: 20 },
      ];

      for (const d of debtors) {
        const fullName = `${d.lastName || ''} ${d.firstName || ''} ${d.middleName || ''}`.trim();
        const birthDateStr = d.birthDate ? new Date(d.birthDate).toLocaleDateString('ru-RU') : '';
        sheet.addRow({
          fullName,
          phone: d.phone || '',
          email: d.email || '',
          passportSeries: d.passportSeries || '',
          passportNumber: d.passportNumber || '',
          birthDate: birthDateStr,
          registrationAddress: d.registrationAddress || '',
          actualAddress: d.actualAddress || '',
          contractsCount: d.contractsCount || 0,
          totalDebt: d.totalDebt || 0,
          remainingDebt: d.remainingDebt || 0,
        });
      }

      sheet.getRow(1).font = { bold: true };
      sheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename=debtors_export.xlsx',
      );

      await workbook.xlsx.write(res);
      res.end();
    } catch (e) {
      console.error('Error exporting debtors to Excel:', e);
      throw new InternalServerErrorException('Ошибка экспорта должников: ' + e.message);
    }
  }
}
