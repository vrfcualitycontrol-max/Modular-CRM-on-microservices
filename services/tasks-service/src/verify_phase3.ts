import { connect, StringCodec } from 'nats';

const GATEWAY_URL = 'http://crm-gateway:80';

async function main() {
  console.log('--- STARTING PHASE 3 VERIFICATION ---');

  // 1. LOGIN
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
  console.log('Login success! User role:', loginData.user.role);

  // 2. CREATE DEBTOR
  console.log('\n2. Creating a new debtor...');
  const randomSuffix = Math.floor(Math.random() * 1000000);
  const debtorRes = await fetch(`${GATEWAY_URL}/api/debtors/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      firstName: 'Операционный',
      lastName: 'Тест',
      middleName: 'Фаза3',
      phone: `+7995${randomSuffix.toString().padStart(7, '0')}`,
      email: `test-phase3-${randomSuffix}@example.com`,
      passportSeries: '5566',
      passportNumber: randomSuffix.toString().padStart(6, '0'),
      birthDate: '1990-05-15T00:00:00.000Z',
      registrationAddress: 'г. Москва, ул. Тестовая, д. 3',
      actualAddress: 'г. Москва, ул. Тестовая, д. 3'
    })
  });

  if (!debtorRes.ok) {
    throw new Error(`Failed to create debtor: ${debtorRes.status} ${await debtorRes.text()}`);
  }

  const debtor = (await debtorRes.json()) as any;
  console.log('Debtor created successfully:', debtor.id, debtor.firstName, debtor.lastName);

  // 3. CREATE CONTRACT
  const contractNumber = `CNT-OP-${randomSuffix}`;
  console.log(`\n3. Creating a new contract ${contractNumber} for debtor...`);
  const contractRes = await fetch(`${GATEWAY_URL}/api/contracts/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      debtorId: debtor.id || debtor.data?.id,
      contractNumber,
      totalAmount: 200000,
      currency: 'RUB'
    })
  });

  if (!contractRes.ok) {
    throw new Error(`Failed to create contract: ${contractRes.status} ${await contractRes.text()}`);
  }

  const contract = (await contractRes.json()) as any;
  console.log('Contract created successfully:', contract.id, 'Total Amount:', contract.totalAmount);

  // 4. WAIT FOR PIPELINE AUTOMATIC PLACEMENT
  console.log('\n4. Waiting 2 seconds for NATS pipeline placement...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // 5. RETRIEVE PIPELINE STAGES & FIND TARGET STAGE
  console.log('\n5. Retrieving pipeline stages...');
  const stagesRes = await fetch(`${GATEWAY_URL}/api/pipeline/stages`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!stagesRes.ok) {
    throw new Error(`Failed to get stages: ${stagesRes.status} ${await stagesRes.text()}`);
  }

  const stages = (await stagesRes.json()) as any[];
  const contactedStage = stages.find((s: any) => s.name === 'Contacted');
  if (!contactedStage) {
    throw new Error('Required stage "Contacted" not found in pipeline stages!');
  }
  console.log(`Found "Contacted" stage with ID: ${contactedStage.id}`);

  // 6. MOVE CONTRACT TO CONTACTED STAGE
  console.log('\n6. Moving contract to "Contacted" stage to trigger NATS pipeline.moved...');
  const moveRes = await fetch(`${GATEWAY_URL}/api/pipeline/move`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      contractId: contract.id,
      targetStageId: contactedStage.id
    })
  });

  if (!moveRes.ok) {
    throw new Error(`Failed to move contract: ${moveRes.status} ${await moveRes.text()}`);
  }
  console.log('Move API response status:', moveRes.status);

  // 7. WAIT FOR EVENT PROPAGATION (tasks-service & interactions-service)
  console.log('\n7. Waiting 2 seconds for event propagation to Tasks and Interactions services...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // 8. VERIFY AUTO-CREATED TASK
  console.log('\n8. Verifying task creation in tasks-service...');
  const tasksRes = await fetch(`${GATEWAY_URL}/api/tasks?assignedToId=&status=PENDING`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!tasksRes.ok) {
    throw new Error(`Failed to fetch tasks: ${tasksRes.status} ${await tasksRes.text()}`);
  }

  const tasks = (await tasksRes.json()) as any[];
  const pipelineTask = tasks.find((t: any) => t.contractId === contract.id && t.title.includes('Contacted'));

  if (pipelineTask) {
    console.log('SUCCESS: Automatic task created for pipeline move:', pipelineTask.title);
  } else {
    console.error('All tasks returned:', JSON.stringify(tasks, null, 2));
    throw new Error('FAILURE: Automatic task was not created in tasks-service for pipeline move!');
  }

  // 9. VERIFY AUTO-LOGGED INTERACTION
  console.log('\n9. Verifying interaction logging in interactions-service...');
  const interactionsRes = await fetch(`${GATEWAY_URL}/api/interactions/debtor/${debtor.id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!interactionsRes.ok) {
    throw new Error(`Failed to fetch interactions: ${interactionsRes.status} ${await interactionsRes.text()}`);
  }

  const interactions = (await interactionsRes.json()) as any[];
  const pipelineInteraction = interactions.find((i: any) => i.comment.includes('Contacted'));

  if (pipelineInteraction) {
    console.log('SUCCESS: Automatic interaction logged for pipeline move:', pipelineInteraction.comment);
  } else {
    console.error('All debtor interactions returned:', JSON.stringify(interactions, null, 2));
    throw new Error('FAILURE: Automatic interaction was not logged in interactions-service!');
  }

  // 10. CREATE PTP
  console.log('\n10. Creating a PTP of 10000 RUB in ptp-service...');
  const ptpDate = new Date();
  ptpDate.setDate(ptpDate.getDate() + 5);
  const ptpRes = await fetch(`${GATEWAY_URL}/api/ptp/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      debtorId: debtor.id,
      contractId: contract.id,
      promisedAmount: 10000,
      promisedDate: ptpDate.toISOString()
    })
  });

  if (!ptpRes.ok) {
    throw new Error(`Failed to create PTP: ${ptpRes.status} ${await ptpRes.text()}`);
  }

  const ptp = (await ptpRes.json()) as any;
  console.log('PTP created successfully:', ptp.id, 'Promised Amount:', ptp.promisedAmount);

  // 11. REGISTER PAYMENT & AUTO-LINK
  console.log('\n11. Registering a Payment of 10000 RUB (without specifying PTP ID for auto-linking)...');
  const paymentRes = await fetch(`${GATEWAY_URL}/api/payments/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      contractId: contract.id,
      amount: 10000,
      paymentSource: 'BANK',
      externalId: `tx-ptp-link-${randomSuffix}`
    })
  });

  if (!paymentRes.ok) {
    throw new Error(`Failed to register payment: ${paymentRes.status} ${await paymentRes.text()}`);
  }

  const payment = (await paymentRes.json()) as any;
  console.log('Payment registered successfully:', payment.id, 'Amount:', payment.amount);

  // 12. WAIT FOR NATS PAYMENT PROPAGATION & AUTO-LINK PROCESSING
  console.log('\n12. Waiting 2 seconds for payment auto-linking & NATS propagation...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // 13. VERIFY PTP STATUS & DEBTOR CONTRACT BALANCE
  console.log('Verifying PTP status is FULFILLED...');
  const updatedPtpRes = await fetch(`${GATEWAY_URL}/api/ptp/${ptp.id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!updatedPtpRes.ok) {
    throw new Error(`Failed to get updated PTP: ${updatedPtpRes.status}`);
  }
  const updatedPtp = (await updatedPtpRes.json()) as any;
  console.log(`PTP Status: ${updatedPtp.status} (Expected: FULFILLED)`);
  if (updatedPtp.status === 'FULFILLED') {
    console.log('SUCCESS: PTP auto-linked and marked as FULFILLED!');
  } else {
    throw new Error(`FAILURE: PTP status is ${updatedPtp.status}, expected FULFILLED`);
  }

  console.log('Checking contract balance reduction in debtors-service...');
  const updatedContractRes = await fetch(`${GATEWAY_URL}/api/contracts/${contract.id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!updatedContractRes.ok) {
    throw new Error(`Failed to get updated contract: ${updatedContractRes.status}`);
  }
  const updatedContract = (await updatedContractRes.json()) as any;
  console.log(`Remaining Amount: ${updatedContract.remainingAmount} (Expected: ${contract.totalAmount - 10000})`);
  if (Number(updatedContract.remainingAmount) === contract.totalAmount - 10000) {
    console.log('SUCCESS: Contract balance reduced correctly by payment!');
  } else {
    throw new Error(`FAILURE: Contract remainingAmount is ${updatedContract.remainingAmount}, expected ${contract.totalAmount - 10000}`);
  }

  // 14. CREATE ANOTHER PTP (FOR PARTIAL AND BROKEN TESTS)
  console.log('\n14. Creating second PTP of 15000 RUB in ptp-service...');
  const ptp2Date = new Date();
  ptp2Date.setDate(ptp2Date.getDate() + 3);
  const ptp2Res = await fetch(`${GATEWAY_URL}/api/ptp/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      debtorId: debtor.id,
      contractId: contract.id,
      promisedAmount: 15000,
      promisedDate: ptp2Date.toISOString()
    })
  });

  if (!ptp2Res.ok) {
    throw new Error(`Failed to create second PTP: ${ptp2Res.status}`);
  }
  const ptp2 = (await ptp2Res.json()) as any;
  console.log('Second PTP created successfully:', ptp2.id, 'Promised Amount:', ptp2.promisedAmount);

  // 15. EMIT NATS EVENT FOR BROKEN PTP AND VERIFY TASK CREATION
  console.log('\n15. Connecting to NATS and publishing ptp.broken event...');
  const nc = await connect({ servers: 'nats://nats:4222' });
  const sc = StringCodec();

  console.log(`Publishing simulated ptp.broken event for PTP ${ptp2.id}...`);
  nc.publish('ptp.broken', sc.encode(JSON.stringify({
    ptpId: ptp2.id,
    debtorId: debtor.id,
    contractId: contract.id,
    promisedAmount: ptp2.promisedAmount,
    promisedDate: ptp2.promisedDate
  })));

  await nc.drain();
  console.log('NATS event published.');

  console.log('Waiting 2 seconds for tasks-service to process ptp.broken event...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  console.log('Verifying broken PTP task creation in tasks-service...');
  const tasksRes2 = await fetch(`${GATEWAY_URL}/api/tasks?assignedToId=&status=PENDING`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const tasks2 = (await tasksRes2.json()) as any[];
  const brokenPtpTask = tasks2.find((t: any) => t.contractId === contract.id && t.priority === 'HIGH' && t.title.includes('PTP'));

  if (brokenPtpTask) {
    console.log('SUCCESS: Task created for broken PTP:', brokenPtpTask.title, 'Priority:', brokenPtpTask.priority);
  } else {
    throw new Error('FAILURE: Task was not created in tasks-service for broken PTP event!');
  }

  // 16. TEST CSV BANK STATEMENT IMPORT
  console.log('\n16. Testing payments bank statement CSV import...');
  const csvContent = `contractId,amount,paymentDate,paymentSource,externalId\r\n${contract.id},5000,,BANK,tx-import-${randomSuffix}\r\n`;
  const fileBlob = new Blob([csvContent], { type: 'text/csv' });

  const formData = new FormData();
  formData.append('file', fileBlob, 'statement.csv');

  console.log('Uploading payments CSV to /api/payments/import...');
  const uploadRes = await fetch(`${GATEWAY_URL}/api/payments/import`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });

  if (!uploadRes.ok) {
    throw new Error(`CSV Import upload failed: ${uploadRes.status} ${await uploadRes.text()}`);
  }

  const uploadResult = (await uploadRes.json()) as any;
  console.log('CSV Import response:', uploadResult);
  if (uploadResult.success && uploadResult.importedCount === 1) {
    console.log(`SUCCESS: Payments spreadsheet imported correctly. Count: ${uploadResult.importedCount}`);
  } else {
    throw new Error(`FAILURE: CSV Import returned unexpected response: ${JSON.stringify(uploadResult)}`);
  }

  console.log('Waiting 2 seconds for import processing & NATS contract balance update...');
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Verify second PTP becomes PARTIAL (since 5000 < 15000 promised)
  console.log('Verifying second PTP status becomes PARTIAL...');
  const updatedPtp2Res = await fetch(`${GATEWAY_URL}/api/ptp/${ptp2.id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const updatedPtp2 = (await updatedPtp2Res.json()) as any;
  console.log(`Second PTP Status: ${updatedPtp2.status} (Expected: PARTIAL)`);
  if (updatedPtp2.status === 'PARTIAL') {
    console.log('SUCCESS: PTP marked as PARTIAL after sub-promised payment amount!');
  } else {
    throw new Error(`FAILURE: Second PTP status is ${updatedPtp2.status}, expected PARTIAL`);
  }

  // Verify contract remaining balance is reduced by 5000 (total paid now = 10000 + 5000 = 15000)
  console.log('Checking contract balance reduction after import...');
  const updatedContractRes2 = await fetch(`${GATEWAY_URL}/api/contracts/${contract.id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const updatedContract2 = (await updatedContractRes2.json()) as any;
  const expectedRemaining = contract.totalAmount - 15000;
  console.log(`Remaining Amount: ${updatedContract2.remainingAmount} (Expected: ${expectedRemaining})`);
  if (Number(updatedContract2.remainingAmount) === expectedRemaining) {
    console.log('SUCCESS: Contract balance reduced correctly by imported payment!');
  } else {
    throw new Error(`FAILURE: Contract remainingAmount is ${updatedContract2.remainingAmount}, expected ${expectedRemaining}`);
  }

  console.log('\n--- ALL PHASE 3 VERIFICATIONS COMPLETED SUCCESSFULLY! ---');
}

main().catch(err => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});
