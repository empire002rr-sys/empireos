
const $ = id => document.getElementById(id);

const supabase = window.empireSupabase;
let mode = 'login';
let currentUser = null;

const activityKey = 'empireos_demo_activity_v1';

$('year').textContent = new Date().getFullYear();

function setMode(next) {
  mode = next;
  $('loginTab').classList.toggle('active', mode === 'login');
  $('registerTab').classList.toggle('active', mode === 'register');
  $('nameLabel').classList.toggle('hidden', mode === 'login');
  $('authSubmit').textContent =
    mode === 'login' ? 'Log in' : 'Create account';
  $('password').autocomplete =
    mode === 'login' ? 'current-password' : 'new-password';
  $('authHint').textContent =
    'Your account is managed securely by Supabase.';
  $('authMessage').textContent = '';
}

$('loginTab').onclick = () => setMode('login');
$('registerTab').onclick = () => setMode('register');

function showApp(user) {
  currentUser = user;
  $('authView').classList.add('hidden');
  $('appView').classList.remove('hidden');
  $('logoutBtn').classList.remove('hidden');

  $('userName').textContent =
    user.user_metadata?.full_name ||
    user.email?.split('@')[0] ||
    'User';

  renderActivity();
}

function showLogin() {
  currentUser = null;
  $('appView').classList.add('hidden');
  $('authView').classList.remove('hidden');
  $('logoutBtn').classList.add('hidden');
}

async function logout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  showLogin();
}

$('logoutBtn').onclick = logout;

$('authForm').onsubmit = async e => {
  e.preventDefault();

  const email = $('email').value.trim().toLowerCase();
  const password = $('password').value;
  const name = $('fullName').value.trim();

  $('authSubmit').disabled = true;
  $('authMessage').textContent = 'Please wait...';

  try {
    if (mode === 'register') {
      if (!name) {
        $('authMessage').textContent = 'Enter your full name.';
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name }
        }
      });

      if (error) throw error;

      if (data.session) {
        showApp(data.user);
      } else {
        $('authMessage').textContent =
          'Account created. Check your email to confirm your account, then log in.';
      }

    } else {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      showApp(data.user);
    }

  } catch (error) {
    $('authMessage').textContent = error.message;
  } finally {
    $('authSubmit').disabled = false;
  }
};

function addActivity(label) {
  let items = [];

  try {
    items = JSON.parse(
      localStorage.getItem(activityKey) || '[]'
    );
  } catch {}

  items.unshift(label + ' · ' + new Date().toLocaleString());

  localStorage.setItem(
    activityKey,
    JSON.stringify(items.slice(0, 8))
  );

  renderActivity();
}

function renderActivity() {
  let items = [];

  try {
    items = JSON.parse(
      localStorage.getItem(activityKey) || '[]'
    );
  } catch {}

  $('emptyActivity').classList.toggle(
    'hidden',
    items.length > 0
  );

  $('activityList').innerHTML = items
    .map(item => '<li>' + escapeHtml(item) + '</li>')
    .join('');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

const dialog = $('serviceDialog');

function openDialog(title, body) {
  $('dialogTitle').textContent = title;
  $('dialogBody').innerHTML = body;
  dialog.showModal();
}

document.querySelectorAll('[data-service]').forEach(button => {
  button.onclick = () => handleService(button.dataset.service);
});

function handleService(service) {
  if (service === 'Betting sites') {
    openDialog(service, `
      <p>Betting services are provided by external companies.
      Only use licensed services and follow local laws. 18+ only.</p>
      <p><a href="https://www.sportybet.com/ng/"
      target="_blank" rel="noopener">Open SportyBet Nigeria</a></p>
    `);
    return;
  }

  if (service === 'Football scores') {
    openDialog(service, `
      <p>Live scores are not connected yet.
      A sports-data provider is needed.</p>
    `);
    return;
  }

  const fields =
    service === 'Airtime' || service === 'Mobile data'
      ? `
        <label>Phone number
          <input id="svcPhone" inputmode="tel"
          placeholder="e.g. 08012345678">
        </label>
        <label>Network
          <select id="svcNetwork">
            <option>MTN</option>
            <option>Airtel</option>
            <option>Glo</option>
            <option>9mobile</option>
          </select>
        </label>
      `
      : service === 'Electricity'
      ? `
        <label>Meter number
          <input id="svcAccount" placeholder="Meter number">
        </label>
        <label>Disco
          <select id="svcProvider">
            <option>Choose provider</option>
            <option>IKEDC</option>
            <option>EKEDC</option>
            <option>Other</option>
          </select>
        </label>
      `
      : service === 'TV bills'
      ? `
        <label>Smartcard / IUC number
          <input id="svcAccount" placeholder="Decoder number">
        </label>
        <label>Provider
          <select id="svcProvider">
            <option>DStv</option>
            <option>GOtv</option>
            <option>Startimes</option>
          </select>
        </label>
      `
      : `
        <label>Customer / account number
          <input id="svcAccount" placeholder="Account number">
        </label>
        <label>Provider
          <input id="svcProvider" placeholder="Water provider">
        </label>
      `;

  openDialog(service, `
    ${fields}
    <label>Amount (₦)
      <input id="svcAmount" type="number" min="1"
      placeholder="Amount">
    </label>
    <p class="hint">
      Demo request only. No payment or bill purchase will happen.
    </p>
    <div class="dialog-actions">
      <button class="primary" id="requestBtn" type="button">
        Save demo request
      </button>
      <button class="quiet" type="button"
      onclick="document.getElementById('serviceDialog').close()">
        Cancel
      </button>
    </div>
  `);

  $('requestBtn').onclick = () => {
    const amount = $('svcAmount').value;

    if (!amount || Number(amount) <= 0) {
      alert('Enter a valid amount.');
      return;
    }

    addActivity(
      service + ' demo request — ₦' +
      Number(amount).toLocaleString('en-NG')
    );

    dialog.close();

    alert(
      'Demo request saved on this device. No money was charged.'
    );
  };
}

$('walletInfo').onclick = () => {
  openDialog('EmpirePay Wallet', `
    <p>This is a visual wallet preview only.
    It does not store real funds, make transfers,
    exchange currencies or process payments.</p>
    <p>Secure payment-provider integration is still required.</p>
  `);
};

async function startApp() {
  if (!supabase) {
    $('authMessage').textContent =
      'Connection problem. Please refresh the page.';
    return;
  }

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    $('authMessage').textContent = error.message;
    return;
  }

  if (data.session) {
    showApp(data.session.user);
  } else {
    showLogin();
  }

  supabase.auth.onAuthStateChange((event, session) => {
    if (session) {
      showApp(session.user);
    } else {
      showLogin();
    }
  });
}

setMode('login');
startApp();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => {});
  });
     }
