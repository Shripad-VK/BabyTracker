// js/drive.js
const CLIENT_ID = '56766729797-untho1t63f0asij68ntci6qjht33ut19.apps.googleusercontent.com';
const FOLDER_ID = '1SncqwXyM7RgS4MNYmwe888LzjOfuyXn3';
const SCOPES = 'https://www.googleapis.com/auth/drive.file';

let tokenClient = null;
let accessToken = null;

function initGoogleAuth(onReady) {
  if (typeof google === 'undefined' || !google.accounts) {
    console.error('Google Identity Services script not loaded yet');
    return;
  }
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: (resp) => {
      if (resp.error) {
        console.error('Auth error:', resp);
        return;
      }
      accessToken = resp.access_token;
      sessionStorage.setItem('gtoken', accessToken);
      if (onReady) onReady();
    }
  });
}

function requestToken() {
  if (!tokenClient) {
    alert('Google auth not initialized. Check CLIENT_ID and script load.');
    return;
  }
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

function getToken() {
  return accessToken || sessionStorage.getItem('gtoken');
}

function isAuthorized() {
  return !!getToken();
}

async function readData() {
  const token = getToken();
  if (!token) throw new Error('Not authorized');
  const q = encodeURIComponent(`'${FOLDER_ID}' in parents and name='data.json' and trashed=false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const list = await res.json();
  if (!list.files || !list.files.length) return { records: [] };
  const fileId = list.files[0].id;
  const contentRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return contentRes.json();
}

async function writeData(data) {
  const token = getToken();
  if (!token) throw new Error('Not authorized');
  const q = encodeURIComponent(`'${FOLDER_ID}' in parents and name='data.json' and trashed=false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const list = await res.json();
  const body = JSON.stringify(data);

  if (list.files && list.files.length) {
    const fileId = list.files[0].id;
    await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body
      }
    );
  } else {
    const boundary = '-------314159265358979323846';
    const metadata = { name: 'data.json', parents: [FOLDER_ID] };
    const multipart = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      `--${boundary}`,
      'Content-Type: application/json',
      '',
      body,
      `--${boundary}--`
    ].join('\r\n');
    await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: multipart
      }
    );
  }
}

async function uploadImage(file) {
  const token = getToken();
  if (!token) throw new Error('Not authorized');
  const metadata = { name: file.name, parents: [FOLDER_ID] };
  const boundary = '-------314159265358979323846';
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const multipart = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    `Content-Type: ${file.type}`,
    'Content-Transfer-Encoding: base64',
    '',
    base64,
    `--${boundary}--`
  ].join('\r\n');
  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipart
    }
  );
  return res.json();
}