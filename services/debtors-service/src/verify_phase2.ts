import { connect, StringCodec } from 'nats';
import * as XLSX from 'xlsx';

const GATEWAY_URL = 'http://crm-gateway:80';

async function main() {
  console.log('--- STARTING PHASE 2 VERIFICATION ---');

  // 1. LOGIN
  console.log('1. Logging in as admin...');
  const loginRes = await fetch(`${GATEWAY_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@crm.local', password: 'password123' }),
  });

  if (!loginRes.ok) {
    throw new Error(`Login failed: ${loginRes.status} ${await loginRes.text()}`);
  }

  const loginData = (await loginRes.json()) as any;
  const token = loginData.accessToken;
  console.log('Login success! User role:', loginData.user.role);

  // 2. CHECK PIPELINE STAGES
  console.log('\n2. Retrieving pipeline stages...');
  const stagesRes = await fetch(`${GATEWAY_URL}/api/pipeline/stages`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!stagesRes.ok) {
    throw new Error(`Failed to get stages: ${stagesRes.status} ${await stagesRes.text()}`);
  }

  const stages = (await stagesRes.json()) as any[];
  console.log(`Found ${stages.length} pipeline stages:`);
  for (const s of stages) {
    console.log(` - [${s.id}] ${s.name} (order: ${s.order})`);
  }

  const newStage = stages.find((s: any) => s.name === 'New');
  const contactedStage = stages.find((s: any) => s.name === 'Contacted');
  if (!newStage || !contactedStage) {
    throw new Error('Required stages "New" or "Contacted" not found!');
  }

  // 3. CREATE DEBTOR
  console.log('\n3. Creating a new debtor...');
  const randomSuffix = Math.floor(Math.random() * 1000000);
  const debtorRes = await fetch(`${GATEWAY_URL}/api/debtors/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      firstName: 'Иван',
      lastName: 'Иванов',
      middleName: 'Иванович',
      phone: `+7999${randomSuffix.toString().padStart(7, '0')}`,
      email: `ivanov-${randomSuffix}@example.com`,
      passportSeries: '1234',
      passportNumber: randomSuffix.toString().padStart(6, '0'),
      birthDate: '1985-10-12T00:00:00.000Z',
      registrationAddress: 'г. Москва, ул. Ленина, д. 1',
      actualAddress: 'г. Москва, ул. Ленина, д. 1',
    }),
  });

  if (!debtorRes.ok) {
    throw new Error(`Failed to create debtor: ${debtorRes.status} ${await debtorRes.text()}`);
  }

  const debtor = (await debtorRes.json()) as any;
  console.log('Debtor response:', JSON.stringify(debtor, null, 2));
  console.log('Debtor created successfully:', debtor.id, debtor.firstName, debtor.lastName);

  // 4. CREATE CONTRACT
  const contractNumber = `CNT-TEST-${randomSuffix}`;
  console.log(`\n4. Creating a new contract ${contractNumber} for debtor...`);
  const contractRes = await fetch(`${GATEWAY_URL}/api/contracts/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      debtorId: debtor.id || debtor.data?.id,
      contractNumber,
      totalAmount: 150000,
      currency: 'RUB',
    }),
  });

  if (!contractRes.ok) {
    throw new Error(`Failed to create contract: ${contractRes.status} ${await contractRes.text()}`);
  }

  const contract = (await contractRes.json()) as any;
  console.log('Contract response:', JSON.stringify(contract, null, 2));
  console.log('Contract created successfully:', contract.id, 'Total Amount:', contract.totalAmount);

  // 5. WAIT & VERIFY AUTOMATIC PLACEMENT IN PIPELINE
  console.log('\n5. Waiting 2 seconds for NATS pipeline placement...');
  await new Promise((resolve) => setTimeout(resolve, 2000));

  console.log('Checking Kanban pipeline grouped contracts...');
  const kanbanRes = await fetch(`${GATEWAY_URL}/api/pipeline/contracts`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!kanbanRes.ok) {
    throw new Error(`Failed to get kanban pipeline: ${kanbanRes.status} ${await kanbanRes.text()}`);
  }

  const kanban = (await kanbanRes.json()) as any[];
  const newStageGroup = kanban.find((g: any) => g.stageName === 'New');
  const foundInNew = newStageGroup?.contracts.find((c: any) => c.contractId === contract.id);

  if (foundInNew) {
    console.log('SUCCESS: Contract is correctly placed in "New" stage in pipeline service!');
  } else {
    console.error('Grouped Kanban Data:', JSON.stringify(kanban, null, 2));
    throw new Error(
      `FAILURE: Contract ${contract.id} not found in "New" stage of pipeline service!`,
    );
  }

  // 6. MOVE CONTRACT TO CONTACTED STAGE
  console.log('\n6. Moving contract to "Contacted" stage...');
  const moveRes = await fetch(`${GATEWAY_URL}/api/pipeline/move`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      contractId: contract.id,
      targetStageId: contactedStage.id,
    }),
  });

  if (!moveRes.ok) {
    throw new Error(`Failed to move contract: ${moveRes.status} ${await moveRes.text()}`);
  }

  console.log('Move API response:', await moveRes.json());

  // Verify move
  const kanbanRes2 = await fetch(`${GATEWAY_URL}/api/pipeline/contracts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const kanban2 = (await kanbanRes2.json()) as any[];
  const contactedStageGroup = kanban2.find((g: any) => g.stageName === 'Contacted');
  const foundInContacted = contactedStageGroup?.contracts.find(
    (c: any) => c.contractId === contract.id,
  );

  if (foundInContacted) {
    console.log('SUCCESS: Contract is correctly moved to "Contacted" stage!');
  } else {
    throw new Error('FAILURE: Contract is not found in "Contacted" stage after move!');
  }

  // 7. EMIT SIMULATED NATS PAYMENT
  console.log('\n7. Connecting to NATS and publishing payment.received event...');
  const nc = await connect({ servers: 'nats://nats:4222' });
  const sc = StringCodec();

  const paymentAmount = 25000;
  console.log(`Publishing payment of ${paymentAmount} for contract ${contract.id}...`);
  nc.publish(
    'payment.received',
    sc.encode(
      JSON.stringify({
        contractId: contract.id,
        amount: paymentAmount,
        paymentId: `pay-${randomSuffix}`,
      }),
    ),
  );

  await nc.drain();
  console.log('NATS event published.');

  // Wait for processor
  console.log('Waiting 2 seconds for payment processing...');
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Retrieve contract to verify balance and status
  console.log('Retrieving contract details to check balance...');
  const updatedContractRes = await fetch(`${GATEWAY_URL}/api/contracts/${contract.id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!updatedContractRes.ok) {
    throw new Error(`Failed to get updated contract: ${updatedContractRes.status}`);
  }
  const updatedContract = (await updatedContractRes.json()) as any;
  console.log(
    `Contract balance: ${updatedContract.remainingAmount} (Expected: ${contract.totalAmount - paymentAmount})`,
  );
  if (Number(updatedContract.remainingAmount) === contract.totalAmount - paymentAmount) {
    console.log('SUCCESS: Contract balance reduced correctly!');
  } else {
    throw new Error(
      `FAILURE: Contract balance is ${updatedContract.remainingAmount}, expected ${contract.totalAmount - paymentAmount}`,
    );
  }

  // Check debtor history
  console.log('\nChecking debtor history for payment record...');
  const historyRes = await fetch(`${GATEWAY_URL}/api/debtors/${debtor.id}/history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const history = (await historyRes.json()) as any[];
  console.log('Debtor History records:', history);
  const paymentHistory = history.find((h: any) => h.changedField === 'remainingAmount');
  if (paymentHistory) {
    console.log('SUCCESS: Debtor history contains remainingAmount change record!');
  } else {
    throw new Error('FAILURE: Debtor history does not contain payment change record!');
  }

  // 8. TEST XLSX SPREADSHEET IMPORT
  console.log('\n8. Testing Excel spreadsheet import...');
  const importSuffix = Math.floor(Math.random() * 1000000);
  const importContractNumber = `IMPORT-CON-${importSuffix}`;

  const sheetData = [
    {
      Фамилия: 'Петров',
      Имя: 'Импорт',
      Отчество: 'Импортович',
      Телефон: `+7999${importSuffix.toString().substring(0, 7).padStart(7, '0')}`,
      Email: `import-${importSuffix}@example.com`,
      'Серия паспорта': '8877',
      'Номер паспорта': importSuffix.toString().substring(0, 6).padStart(6, '0'),
      'Дата рождения': '1992-08-15',
      'Адрес регистрации': 'г. Тест, ул. Тестовая, 1',
      'Фактический адрес': 'г. Тест, ул. Тестовая, 1',
      'Номер договора': importContractNumber,
      'Сумма долга': '85000',
      Валюта: 'RUB',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Debtors');
  const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  // Prepare FormData
  const formData = new FormData();
  const fileBlob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  formData.append('file', fileBlob, 'debtors.xlsx');

  console.log('Uploading xlsx sheet to import endpoint...');
  const uploadRes = await fetch(`${GATEWAY_URL}/api/debtors/import`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!uploadRes.ok) {
    throw new Error(`Import upload failed: ${uploadRes.status} ${await uploadRes.text()}`);
  }

  const uploadData = (await uploadRes.json()) as any;
  console.log('Upload response:', uploadData);
  if (uploadData.success) {
    console.log(`SUCCESS: Import job queued with jobId: ${uploadData.jobId}`);
  } else {
    throw new Error('FAILURE: Import did not return success status');
  }

  // Wait 3 seconds for BullMQ to process import
  console.log('Waiting 3 seconds for BullMQ processor and NATS pipeline placement...');
  await new Promise((resolve) => setTimeout(resolve, 3000));

  // Verify that imported contract exists
  console.log(`Checking if imported contract ${importContractNumber} exists...`);
  const searchRes = await fetch(
    `${GATEWAY_URL}/api/contracts/search?number=${importContractNumber}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!searchRes.ok) {
    throw new Error(`FAILURE: Imported contract ${importContractNumber} not found!`);
  }
  const importedContract = (await searchRes.json()) as any;
  console.log(
    'SUCCESS: Imported contract found:',
    importedContract.id,
    'remainingAmount:',
    importedContract.remainingAmount,
  );

  // Verify that imported contract was placed in Kanban stage "New"
  console.log('Checking Kanban pipeline for imported contract...');
  const kanbanRes3 = await fetch(`${GATEWAY_URL}/api/pipeline/contracts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const kanban3 = (await kanbanRes3.json()) as any[];
  const newStageGroup3 = kanban3.find((g: any) => g.stageName === 'New');
  const foundImportedInNew = newStageGroup3?.contracts.find(
    (c: any) => c.contractId === importedContract.id,
  );

  if (foundImportedInNew) {
    console.log('SUCCESS: Imported contract was automatically placed in "New" stage in Kanban!');
  } else {
    throw new Error('FAILURE: Imported contract not found in "New" stage in Kanban!');
  }

  console.log('\n--- ALL PHASE 2 VERIFICATIONS COMPLETED SUCCESSFULLY! ---');
}

main().catch((err) => {
  console.error('\n❌ VERIFICATION FAILED:', err);
  process.exit(1);
});
