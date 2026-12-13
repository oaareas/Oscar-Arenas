(function () {
  var config = window.SUPABASE_CONFIG || {};
  var loginPanel = document.getElementById('login-panel');
  var dashboardPanel = document.getElementById('dashboard-panel');
  var loginForm = document.getElementById('login-form');
  var loginLinkButton = document.getElementById('enviar-enlace');
  var addForm = document.getElementById('agregar-form');
  var logoutButton = document.getElementById('cerrar-sesion');
  var rows = document.getElementById('filas-registros');
  var records = [];
  var tokenKey = 'oscar-admin-access-token';
  var configured = config.url && config.anonKey && !config.url.includes('TU_PROJECT_REF') && !config.anonKey.includes('REEMPLAZA_');

  function setStatus(form, message, kind) {
    var status = form.querySelector('.form-status');
    status.className = 'form-status' + (kind ? ' ' + kind : '');
    status.textContent = message || '';
  }

  function showDashboard(signedIn) {
    loginPanel.hidden = signedIn;
    dashboardPanel.hidden = !signedIn;
    logoutButton.hidden = !signedIn;
  }

  function headers(withAuth) {
    var result = { apikey: config.anonKey, 'Content-Type': 'application/json' };
    if (withAuth) result.Authorization = 'Bearer ' + sessionStorage.getItem(tokenKey);
    return result;
  }

  function formatDate(value) {
    var date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function cell(text) {
    var td = document.createElement('td');
    td.textContent = text || '—';
    return td;
  }

  function renderRecords() {
    var query = document.getElementById('buscar-registros').value.trim().toLowerCase();
    var filtered = records.filter(function (record) {
      return (record.nombre + ' ' + record.apellidos + ' ' + record.email).toLowerCase().includes(query);
    });
    rows.replaceChildren();
    filtered.forEach(function (record) {
      var tr = document.createElement('tr');
      tr.appendChild(cell(record.nombre + ' ' + record.apellidos));
      var contact = document.createElement('td');
      var email = document.createElement('a');
      email.href = 'mailto:' + encodeURIComponent(record.email);
      email.textContent = record.email;
      var phone = document.createElement('span');
      phone.className = 'table-secondary';
      phone.textContent = record.telefono;
      contact.append(email, phone);
      tr.appendChild(contact);
      tr.appendChild(cell(record.servicio));
      tr.appendChild(cell(formatDate(record.created_at)));
      tr.appendChild(cell(record.origen === 'panel' ? 'Panel' : 'Web'));
      rows.appendChild(tr);
    });
    document.getElementById('sin-registros').hidden = filtered.length !== 0;
    document.getElementById('total-registros').textContent = String(records.length);
    var weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    document.getElementById('registros-recientes').textContent = String(records.filter(function (record) {
      return new Date(record.created_at).getTime() >= weekAgo;
    }).length);
  }

  async function request(url, options) {
    var response = await fetch(url, options);
    var result = await response.json().catch(function () { return {}; });
    if (response.status === 401) {
      sessionStorage.removeItem(tokenKey);
      showDashboard(false);
    }
    if (!response.ok) throw new Error(result.error_description || result.msg || result.message || result.error || result.error_code || result.code || ('Error HTTP ' + response.status));
    return result;
  }

  async function loadRecords() {
    var status = document.getElementById('estado-carga');
    status.textContent = 'Cargando…';
    try {
      var result = await request(config.url.replace(/\/$/, '') + '/functions/v1/admin-users', {
        headers: headers(true)
      });
      records = result.registros || [];
      renderRecords();
      status.textContent = records.length + (records.length === 1 ? ' registro' : ' registros');
    } catch (error) {
      status.textContent = error.message;
    }
  }

  loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (!configured) {
      setStatus(loginForm, 'Configura la URL y la clave pública en js/supabase-config.js.', 'error');
      return;
    }
    var button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    setStatus(loginForm, 'Validando acceso…');
    try {
      var values = new FormData(loginForm);
      var result = await request(config.url.replace(/\/$/, '') + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: headers(false),
        body: JSON.stringify({ email: values.get('email'), password: values.get('password') })
      });
      sessionStorage.setItem(tokenKey, result.access_token);
      loginForm.reset();
      setStatus(loginForm, '');
      showDashboard(true);
      await loadRecords();
    } catch (error) {
      setStatus(loginForm, error.message || 'No se pudo iniciar sesión.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  loginLinkButton.addEventListener('click', async function () {
    if (!configured) {
      setStatus(loginForm, 'El panel necesita la configuración pública de Supabase.', 'error');
      return;
    }
    var email = loginForm.elements.email.value.trim();
    if (!email) {
      setStatus(loginForm, 'Escribe tu correo para enviarte un enlace de acceso.', 'error');
      loginForm.elements.email.focus();
      return;
    }
    loginLinkButton.disabled = true;
    setStatus(loginForm, 'Enviando enlace seguro…');
    try {
      await request(config.url.replace(/\/$/, '') + '/auth/v1/otp?redirect_to=' + encodeURIComponent(window.location.origin + window.location.pathname), {
        method: 'POST',
        headers: headers(false),
        body: JSON.stringify({
          email: email,
          create_user: false,
        })
      });
      setStatus(loginForm, 'Si el correo pertenece a una cuenta, recibirás un enlace para entrar.', 'ok');
    } catch (error) {
      setStatus(loginForm, error.message || 'No se pudo enviar el enlace.', 'error');
    } finally {
      loginLinkButton.disabled = false;
    }
  });

  addForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (!sessionStorage.getItem(tokenKey)) {
      showDashboard(false);
      return;
    }
    var button = addForm.querySelector('button[type="submit"]');
    var values = new FormData(addForm);
    var payload = {};
    values.forEach(function (value, key) { payload[key] = value; });
    payload.acepta_privacidad = addForm.elements.acepta_privacidad.checked;
    button.disabled = true;
    setStatus(addForm, 'Guardando…');
    try {
      await request(config.url.replace(/\/$/, '') + '/functions/v1/admin-users', {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(payload)
      });
      addForm.reset();
      setStatus(addForm, 'Registro agregado.', 'ok');
      await loadRecords();
    } catch (error) {
      setStatus(addForm, error.message, 'error');
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById('actualizar-registros').addEventListener('click', loadRecords);
  document.getElementById('buscar-registros').addEventListener('input', renderRecords);
  logoutButton.addEventListener('click', function () {
    sessionStorage.removeItem(tokenKey);
    records = [];
    showDashboard(false);
  });

  var authParams = new URLSearchParams(window.location.hash.slice(1));
  var magicToken = authParams.get('access_token');
  if (magicToken && ['magiclink', 'invite'].includes(authParams.get('type'))) {
    sessionStorage.setItem(tokenKey, magicToken);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  if (!configured) setStatus(loginForm, 'El panel necesita la configuración pública de Supabase.', 'error');
  showDashboard(Boolean(sessionStorage.getItem(tokenKey)));
  if (sessionStorage.getItem(tokenKey) && configured) loadRecords();
})();

