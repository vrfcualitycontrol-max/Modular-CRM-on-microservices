import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboard() {
    try {
      const debtorsCountResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as count FROM debtors.debtors WHERE deleted_at IS NULL
      `;
      const contractsCountResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as count FROM debtors.contracts
      `;
      const debtTotalsResult = await this.prisma.$queryRaw<any[]>`
        SELECT 
          COALESCE(SUM(total_amount), 0)::float as total_debt,
          COALESCE(SUM(remaining_amount), 0)::float as remaining_debt
        FROM debtors.contracts
      `;
      const collectedAmountResult = await this.prisma.$queryRaw<any[]>`
        SELECT COALESCE(SUM(amount), 0)::float as count FROM ptp.payments
      `;
      const activePtpsResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as count FROM ptp.ptp_records WHERE status = 'PENDING'
      `;
      const brokenPtpsResult = await this.prisma.$queryRaw<any[]>`
        SELECT COUNT(*)::int as count FROM ptp.ptp_records WHERE status = 'BROKEN'
      `;

      const totalDebtors = debtorsCountResult[0]?.count || 0;
      const totalContracts = contractsCountResult[0]?.count || 0;
      const totalDebt = debtTotalsResult[0]?.total_debt || 0;
      const remainingDebt = debtTotalsResult[0]?.remaining_debt || 0;
      const collectedAmount = collectedAmountResult[0]?.count || 0;
      const activePtp = activePtpsResult[0]?.count || 0;
      const overduePtp = brokenPtpsResult[0]?.count || 0;

      // Collection Rate (collected amount divided by total debt)
      const collectionRate = totalDebt > 0 ? (collectedAmount / totalDebt) * 100 : 0;

      return {
        totalDebtors,
        totalContracts,
        totalDebt,
        remainingDebt,
        collectedAmount,
        collectionRate: Math.round(collectionRate * 100) / 100,
        activePtp,
        overduePtp,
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
        label: r.label,
        collected: r.collected || 0,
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
          COUNT(cp.contract_id)::int as count 
        FROM pipeline.pipeline_stages ps 
        LEFT JOIN pipeline.contract_pipelines cp ON ps.id = cp.stage_id 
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
        color: colors[r.stageName] || '#94a3b8',
        count: r.count || 0,
      }));
    } catch (e) {
      console.error('Error fetching pipeline conversion:', e);
      throw new InternalServerErrorException('Ошибка при расчете конверсии воронки: ' + e.message);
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
}
