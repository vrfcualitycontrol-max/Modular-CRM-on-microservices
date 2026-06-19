import { connect, StringCodec } from 'nats';
import { io } from 'socket.io-client';

const GATEWAY_URL = 'http://crm-gateway:80';

async function main() {
  console.log('--- STARTING PHASE 4 VERIFICATION ---');

  // 1. LOGIN AS ADMIN
  console.log('1. Logging in as admin...');
  const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@crm.local', password: 'password123' })
  });

  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
  }

  const loginData = (await loginRes.json()) as any;
  const token = loginData.accessToken;
  const adminId = loginData.user.id;
  console.log(`Login success! User: ${loginData.user.email}, Role: ${loginData.user.role}, ID: ${adminId}`);

  // 2. CHECK ANALYTICS ENDPOINTS
  console.log('\n2. Testing Analytics Service endpoints...');

  // GET /dashboard
  console.log('Fetching /api/analytics/dashboard...');
  const dashboardRes = await fetch(`${GATEWAY_URL}/api/analytics/dashboard`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!dashboardRes.ok) {
    throw new Error(`GET /dashboard failed: ${dashboardRes.status} ${await dashboardRes.text()}`);
  }
  const dashboardData = await dashboardRes.json();
  console.log('Dashboard KPI data:', JSON.stringify(dashboardData, null, 2));

  // GET /collection-rate
  console.log('Fetching /api/analytics/collection-rate?period=monthly...');
  const collectionRateRes = await fetch(`${GATEWAY_URL}/api/analytics/collection-rate?period=monthly`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!collectionRateRes.ok) {
    throw new Error(`GET /collection-rate failed: ${collectionRateRes.status}`);
  }
  const collectionRateData = await collectionRateRes.json();
  console.log('Collection rate data:', JSON.stringify(collectionRateData, null, 2));

  // GET /ptp-fulfillment
  console.log('Fetching /api/analytics/ptp-fulfillment...');
  const ptpFullRes = await fetch(`${GATEWAY_URL}/api/analytics/ptp-fulfillment`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!ptpFullRes.ok) {
    throw new Error(`GET /ptp-fulfillment failed: ${ptpFullRes.status}`);
  }
  const ptpFullData = await ptpFullRes.json();
  console.log('PTP fulfillment rate data:', JSON.stringify(ptpFullData, null, 2));

  // GET /collector-activity
  console.log('Fetching /api/analytics/collector-activity...');
  const collectorActRes = await fetch(`${GATEWAY_URL}/api/analytics/collector-activity`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!collectorActRes.ok) {
    throw new Error(`GET /collector-activity failed: ${collectorActRes.status}`);
  }
  const collectorActData = await collectorActRes.json();
  console.log('Collector activity data:', JSON.stringify(collectorActData, null, 2));

  // GET /pipeline-conversion
  console.log('Fetching /api/analytics/pipeline-conversion...');
  const pipelineConvRes = await fetch(`${GATEWAY_URL}/api/analytics/pipeline-conversion`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!pipelineConvRes.ok) {
    throw new Error(`GET /pipeline-conversion failed: ${pipelineConvRes.status}`);
  }
  const pipelineConvData = await pipelineConvRes.json();
  console.log('Pipeline conversion data:', JSON.stringify(pipelineConvData, null, 2));

  // GET /overdue-aging
  console.log('Fetching /api/analytics/overdue-aging...');
  const overdueAgingRes = await fetch(`${GATEWAY_URL}/api/analytics/overdue-aging`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!overdueAgingRes.ok) {
    throw new Error(`GET /overdue-aging failed: ${overdueAgingRes.status}`);
  }
  const overdueAgingData = await overdueAgingRes.json();
  console.log('Overdue aging data:', JSON.stringify(overdueAgingData, null, 2));

  // POST /export
  console.log('Posting to /api/analytics/export for Excel file...');
  const exportRes = await fetch(`${GATEWAY_URL}/api/analytics/export`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!exportRes.ok) {
    throw new Error(`POST /export failed: ${exportRes.status} ${await exportRes.text()}`);
  }
  const contentType = exportRes.headers.get('content-type') || '';
  console.log(`Export file content-type: ${contentType}`);
  if (!contentType.includes('openxmlformats-officedocument')) {
    throw new Error(`Export returned incorrect content-type: ${contentType}, expected spreadsheetml`);
  }
  const buffer = await exportRes.arrayBuffer();
  console.log(`Export Excel file generated successfully! Size: ${buffer.byteLength} bytes.`);

  // 3. WEBSOCKET GATEWAY & NOTIFICATIONS
  console.log('\n3. Testing WebSocket connection & JWT Handshake...');
  const socket = io('http://crm-gateway:80', {
    auth: { token }
  });

  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.disconnect();
      reject(new Error('WebSocket connection timed out (handshake failed)'));
    }, 5000);

    socket.on('connect', () => {
      console.log('WebSocket connection established and authenticated successfully!');
      clearTimeout(timeout);
      resolve();
    });

    socket.on('connect_error', (err) => {
      clearTimeout(timeout);
      reject(new Error(`WebSocket connection error: ${err.message}`));
    });
  });

  // Keep track of socket notifications received
  const receivedNotifications: any[] = [];
  socket.on('notification.new', (data) => {
    console.log('🔔 RECEIVED REAL-TIME WEBSOCKET NOTIFICATION:', data);
    receivedNotifications.push(data);
  });

  // 4. TEST NOTIFICATIONS LOGS & SETTINGS ENDPOINTS
  console.log('\n4. Testing Notifications Service REST APIs...');

  // GET /settings
  console.log('Fetching notification settings...');
  const settingsRes = await fetch(`${GATEWAY_URL}/api/notifications/settings`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!settingsRes.ok) {
    throw new Error(`GET /settings failed: ${settingsRes.status}`);
  }
  const settingsData = await settingsRes.json();
  console.log('Current notification settings:', settingsData);

  // PATCH /settings
  console.log('Updating settings (disabling taskReminders temporarily)...');
  const updateSettingsRes = await fetch(`${GATEWAY_URL}/api/notifications/settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ taskReminders: false })
  });
  if (!updateSettingsRes.ok) {
    throw new Error(`PATCH /settings failed: ${updateSettingsRes.status}`);
  }
  const updatedSettings = await updateSettingsRes.json();
  console.log('Updated settings response:', updatedSettings);
  if (updatedSettings.taskReminders !== false) {
    throw new Error('Failed to update taskReminders in settings');
  }

  // Restore settings
  console.log('Restoring settings (enabling taskReminders)...');
  await fetch(`${GATEWAY_URL}/api/notifications/settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ taskReminders: true })
  });

  // 5. SIMULATE NATS EVENTS TO TRIGGER NOTIFICATIONS
  console.log('\n5. Simulating NATS events for notification triggers...');
  const nc = await connect({ servers: 'nats://nats:4222' });
  const sc = StringCodec();

  // Create a dummy debtor and contract to have references
  const randomSuffix = Math.floor(Math.random() * 1000000);
  console.log('Creating contract for event test...');
  const debtorRes = await fetch(`${GATEWAY_URL}/api/debtors/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      firstName: 'Уведомительный',
      lastName: 'Тест',
      middleName: 'Фаза4',
      phone: `+7996${randomSuffix.toString().padStart(7, '0')}`,
      email: `test-phase4-${randomSuffix}@example.com`,
      passportSeries: '7788',
      passportNumber: randomSuffix.toString().padStart(6, '0'),
      birthDate: '1992-08-20T00:00:00.000Z',
      registrationAddress: 'г. Москва, ул. Уведомлений, д. 4',
      actualAddress: 'г. Москва, ул. Уведомлений, д. 4'
    })
  });
  const debtor = await debtorRes.json();
  const debtorId = debtor.id || debtor.data?.id;

  const contractRes = await fetch(`${GATEWAY_URL}/api/contracts/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      debtorId,
      contractNumber: `CNT-NOTIF-${randomSuffix}`,
      totalAmount: 150000,
      currency: 'RUB'
    })
  });
  const contract = await contractRes.json();
  
  // Assign the contract to the admin user so we receive the notification
  console.log(`Assigning contract ${contract.id} to admin ${adminId}...`);
  await fetch(`${GATEWAY_URL}/api/contracts/${contract.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      assignedToId: adminId
    })
  });

  // A. Simulate task.overdue event
  console.log('Publishing task.overdue NATS event...');
  nc.publish('task.overdue', sc.encode(JSON.stringify({
    taskId: `task-${randomSuffix}`,
    title: `Срочный звонок по контракту ${contract.contractNumber}`,
    dueDate: new Date().toISOString(),
    assignedToId: adminId
  })));

  // B. Simulate ptp.broken event
  console.log('Publishing ptp.broken NATS event...');
  nc.publish('ptp.broken', sc.encode(JSON.stringify({
    ptpId: `ptp-${randomSuffix}`,
    debtorId,
    contractId: contract.id,
    promisedAmount: 25000,
    promisedDate: new Date().toISOString()
  })));

  await nc.drain();
  console.log('NATS events published. Waiting 3 seconds for propagation...');
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Verify real-time messages received on WebSocket
  console.log(`WebSocket received notifications count: ${receivedNotifications.length}`);
  if (receivedNotifications.length < 2) {
    throw new Error(`Expected at least 2 WebSocket notifications, got ${receivedNotifications.length}`);
  }
  
  const hasTaskOverdue = receivedNotifications.some(n => n.type === 'task_reminder' && n.title.includes('Просрочена задача'));
  const hasPtpBroken = receivedNotifications.some(n => n.type === 'ptp_reminder' && n.title.includes('Нарушено обещание'));

  if (hasTaskOverdue && hasPtpBroken) {
    console.log('SUCCESS: Both real-time WebSocket notifications received correctly!');
  } else {
    console.error('Received socket messages:', receivedNotifications);
    throw new Error('FAILURE: Did not receive expected real-time notifications for task.overdue and ptp.broken');
  }

  // 6. VERIFY NOTIFICATIONS DATABASE RECORDS AND CRUD
  console.log('\n6. Verifying notifications log REST CRUD...');

  // GET /api/notifications/
  const listRes = await fetch(`${GATEWAY_URL}/api/notifications/`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!listRes.ok) {
    throw new Error(`GET /api/notifications/ failed: ${listRes.status}`);
  }
  const notifList = await listRes.json() as any[];
  console.log(`Total notifications in database for admin: ${notifList.length}`);
  if (notifList.length < 2) {
    throw new Error('Expected at least 2 notifications in DB log');
  }

  // GET /api/notifications/unread-count
  const unreadRes = await fetch(`${GATEWAY_URL}/api/notifications/unread-count`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const unreadData = await unreadRes.json();
  console.log('Unread count before reading:', unreadData);
  if (unreadData.count < 2) {
    throw new Error(`Expected unread count to be at least 2, got ${unreadData.count}`);
  }

  // PATCH /api/notifications/:id/read
  const firstUnread = notifList.find(n => !n.isRead);
  if (!firstUnread) {
    throw new Error('No unread notification found in DB to mark as read');
  }
  console.log(`Marking notification ${firstUnread.id} as read...`);
  const readRes = await fetch(`${GATEWAY_URL}/api/notifications/${firstUnread.id}/read`, {
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!readRes.ok) {
    throw new Error(`PATCH /:id/read failed: ${readRes.status}`);
  }
  const readResult = await readRes.json();
  console.log('Notification read result:', readResult);
  if (!readResult.isRead) {
    throw new Error('Notification isRead was not set to true');
  }

  // Check updated unread count
  const unreadRes2 = await fetch(`${GATEWAY_URL}/api/notifications/unread-count`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const unreadData2 = await unreadRes2.json();
  console.log('Unread count after reading one:', unreadData2);
  if (unreadData2.count !== unreadData.count - 1) {
    throw new Error(`Expected unread count to decrease by 1, expected ${unreadData.count - 1}, got ${unreadData2.count}`);
  }

  // PATCH /api/notifications/read-all
  console.log('Marking all notifications as read...');
  const readAllRes = await fetch(`${GATEWAY_URL}/api/notifications/read-all`, {
    method: 'PATCH',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!readAllRes.ok) {
    throw new Error(`PATCH /read-all failed: ${readAllRes.status}`);
  }

  // Check unread count is 0
  const unreadRes3 = await fetch(`${GATEWAY_URL}/api/notifications/unread-count`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const unreadData3 = await unreadRes3.json();
  console.log('Unread count after read-all:', unreadData3);
  if (unreadData3.count !== 0) {
    throw new Error(`Expected unread count to be 0, got ${unreadData3.count}`);
  }

  socket.disconnect();
  console.log('\n--- ALL PHASE 4 VERIFICATIONS COMPLETED SUCCESSFULLY! ---');
}

main().catch(err => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});
