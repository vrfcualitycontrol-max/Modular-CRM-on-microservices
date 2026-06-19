const AUTH_URL = 'http://localhost:3001';
const USERS_URL = 'http://users-service:3002';

async function testHealth() {
  console.log('Testing health endpoints inside container...');
  
  const authHealth = await fetch(`${AUTH_URL}/health`).then(r => r.json());
  console.log('Auth Service Health:', authHealth);

  const usersHealth = await fetch(`${USERS_URL}/health`).then(r => r.json());
  console.log('Users Service Health:', usersHealth);
}

async function testAuthFlow() {
  console.log('\n--- Testing Auth Flow (Admin) ---');

  // 1. Login
  console.log('1. Logging in as admin@crm.local...');
  const loginRes = await fetch(`${AUTH_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@crm.local', password: 'password123' })
  });

  if (!loginRes.ok) {
    console.error('Login failed:', await loginRes.text());
    return;
  }

  const loginData = await loginRes.json();
  console.log('Login Success. User role:', loginData.user.role);
  
  const setCookie = loginRes.headers.get('set-cookie');
  console.log('Set-Cookie Header:', setCookie);
  const adminToken = loginData.accessToken;

  // Extract refresh token from cookie
  let refreshTokenCookie = '';
  if (setCookie) {
    const match = setCookie.match(/refreshToken=([^;]+)/);
    if (match) {
      refreshTokenCookie = match[0];
      console.log('Extracted Refresh Token Cookie:', refreshTokenCookie);
    }
  }

  // 2. Call /me
  console.log('\n2. Querying /me...');
  const meRes = await fetch(`${AUTH_URL}/me`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  console.log('/me status:', meRes.status, await meRes.json());

  // 3. Call Users List as Admin
  console.log('\n3. Querying Users Service / (Admin)...');
  const usersRes = await fetch(`${USERS_URL}/`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  const usersData = await usersRes.json();
  console.log('Users List status:', usersRes.status, `Got ${usersData.length} users`);

  // 4. Token Refresh
  console.log('\n4. Refreshing tokens...');
  const refreshRes = await fetch(`${AUTH_URL}/refresh`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Cookie': refreshTokenCookie
    }
  });
  console.log('Refresh Status:', refreshRes.status);
  if (refreshRes.ok) {
    const refreshData = await refreshRes.json();
    console.log('Refresh Success. New Access Token received.');
  } else {
    console.error('Refresh Failed:', await refreshRes.text());
  }

  // 5. Test Collector RBAC
  console.log('\n--- Testing RBAC (Collector) ---');
  console.log('Logging in as collector1@crm.local...');
  const collLoginRes = await fetch(`${AUTH_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'collector1@crm.local', password: 'password123' })
  });

  const collLoginData = await collLoginRes.json();
  const collToken = collLoginData.accessToken;
  console.log('Collector logged in. Token acquired.');

  console.log('\nQuerying Users Service as Collector (should return 403)...');
  const collUsersRes = await fetch(`${USERS_URL}/`, {
    headers: { 'Authorization': `Bearer ${collToken}` }
  });
  console.log('Users List as collector status:', collUsersRes.status);
  if (collUsersRes.status === 403) {
    console.log('SUCCESS: Access Forbidden for Collector.');
  } else {
    console.error('FAILURE: Unexpected status:', collUsersRes.status, await collUsersRes.json());
  }

  console.log('\nTrying to register user as Collector (should return 403)...');
  const regRes = await fetch(`${AUTH_URL}/register`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${collToken}`
    },
    body: JSON.stringify({
      email: `newuser_coll_${Date.now()}@crm.local`,
      password: 'password123',
      firstName: 'New',
      lastName: 'Collector',
      role: 'COLLECTOR'
    })
  });
  console.log('/register status:', regRes.status);
  if (regRes.status === 403) {
    console.log('SUCCESS: Registration Forbidden for Collector.');
  } else {
    console.error('FAILURE: Unexpected status:', regRes.status, await regRes.json());
  }

  const uniqueEmail = `newuser_${Date.now()}@crm.local`;
  console.log(`\nRegistering user as Admin (email: ${uniqueEmail}) (should return 201)...`);
  const adminRegRes = await fetch(`${AUTH_URL}/register`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      email: uniqueEmail,
      password: 'password123',
      firstName: 'New',
      lastName: 'Collector',
      role: 'COLLECTOR'
    })
  });
  console.log('/register as admin status:', adminRegRes.status);
  if (adminRegRes.status === 201) {
    const newUser = await adminRegRes.json();
    console.log('SUCCESS: Registered new user successfully:', newUser);

    console.log('\n--- Testing User Update and Deactivation ---');
    console.log(`Updating user ${newUser.id} firstName to 'UpdatedName'...`);
    const updateRes = await fetch(`${USERS_URL}/${newUser.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ firstName: 'UpdatedName' })
    });
    console.log('Update status:', updateRes.status);
    if (updateRes.status === 200) {
      const updatedUser = await updateRes.json();
      console.log('SUCCESS: Updated user successfully:', updatedUser);
    } else {
      console.error('FAILURE: Update failed status:', updateRes.status, await updateRes.text());
    }

    console.log(`Deactivating user ${newUser.id}...`);
    const deactivateRes = await fetch(`${USERS_URL}/${newUser.id}/deactivate`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    });
    console.log('Deactivate status:', deactivateRes.status);
    if (deactivateRes.status === 200) {
      const deactivatedUser = await deactivateRes.json();
      console.log('SUCCESS: Deactivated user successfully:', deactivatedUser);
    } else {
      console.error('FAILURE: Deactivation failed status:', deactivateRes.status, await deactivateRes.text());
    }
  } else {
    console.error('FAILURE: Unexpected status:', adminRegRes.status, await adminRegRes.json());
  }
}

async function run() {
  try {
    await testHealth();
    await testAuthFlow();
  } catch (err) {
    console.error('Test script encountered an error:', err);
  }
}

run();
