(function () {
  var forms = document.querySelectorAll('.registro-form');
  if (!forms.length) return;

  var config = window.SUPABASE_CONFIG || {};
  var configured = config.url && config.anonKey && !config.url.includes('TU_PROJECT_REF') && !config.anonKey.includes('REEMPLAZA_');
  var messages = {
    nombre: 'Escribe tu nombre (mínimo 2 letras).',
    apellidos: 'Escribe tus apellidos (mínimo 2 letras).',
    email: 'Escribe un correo válido.',
    telefono: 'Escribe un teléfono válido.',
    servicio: 'Selecciona un servicio.',
    acepta_privacidad: 'Debes aceptar el tratamiento de datos para registrarte.'
  };

  function errorBox(form, field) {
    return field.type === 'checkbox'
      ? form.querySelector('.checkbox-error')
      : field.parentElement.querySelector('.field-error');
  }

  function validate(form, field) {
    if (!field.name || field.name.charAt(0) === '_' || field.type === 'hidden') return true;
    if (field.type !== 'checkbox') field.value = field.value.trimStart();
    var valid = field.checkValidity();
    var box = errorBox(form, field);
    if (box) box.textContent = valid ? '' : (messages[field.name] || field.validationMessage);
    field.setAttribute('aria-invalid', valid ? 'false' : 'true');
    return valid;
  }

  Array.prototype.forEach.call(forms, function (form) {
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');

    Array.prototype.forEach.call(form.elements, function (field) {
      field.addEventListener('blur', function () {
        if (field.value || field.type === 'checkbox') validate(form, field);
      });
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') validate(form, field);
      });
      field.addEventListener('change', function () {
        if (field.type === 'checkbox' || field.tagName === 'SELECT') validate(form, field);
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var firstInvalid = null;
      Array.prototype.forEach.call(form.elements, function (field) {
        if (!validate(form, field) && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        status.className = 'form-status error';
        status.textContent = 'Revisa los campos marcados.';
        return;
      }
      if (!configured) {
        status.className = 'form-status error';
        status.textContent = 'El registro aún no está conectado. Falta configurar js/supabase-config.js.';
        return;
      }

      var values = new FormData(form);
      var payload = {};
      values.forEach(function (value, key) { payload[key] = value; });
      payload.acepta_privacidad = form.elements.acepta_privacidad.checked;

      button.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Enviando registro…';
      fetch(config.url.replace(/\/$/, '') + '/functions/v1/registro', {
        method: 'POST',
        headers: { apikey: config.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (result) {
          if (!response.ok) throw new Error(result.error || 'No se pudo guardar el registro.');
          return result;
        });
      }).then(function () {
        form.reset();
        Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (field) {
          field.setAttribute('aria-invalid', 'false');
        });
        Array.prototype.forEach.call(form.querySelectorAll('.field-error'), function (box) { box.textContent = ''; });
        status.className = 'form-status ok';
        status.textContent = '¡Registro recibido! Gracias por tu interés.';
      }).catch(function (error) {
        status.className = 'form-status error';
        status.textContent = error.message || 'No se pudo enviar el registro. Inténtalo de nuevo más tarde.';
      }).finally(function () {
        button.disabled = false;
      });
    });
  });
})();

