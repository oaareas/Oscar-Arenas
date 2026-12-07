(function () {
  var form = document.getElementById('registro-form');
  if (!form) return;
  var status = form.querySelector('.form-status');
  var button = form.querySelector('button[type="submit"]');

  var mensajes = {
    nombre: 'Escribe tu nombre (mínimo 2 letras).',
    apellidos: 'Escribe tus apellidos (mínimo 2 letras).',
    email: 'Escribe un correo válido, por ejemplo nombre@correo.com.',
    telefono: 'Escribe un teléfono válido (solo números, espacios, + o guiones).',
    servicio: 'Selecciona un servicio.',
    acepta_privacidad: 'Debes aceptar el tratamiento de datos para registrarte.'
  };

  function errorBox(field) {
    if (field.type === 'checkbox') return form.querySelector('.checkbox-error');
    return field.parentElement.querySelector('.field-error');
  }

  function validar(field) {
    if (!field.name || field.name.charAt(0) === '_' || field.type === 'hidden') return true;
    if (field.type !== 'checkbox') field.value = field.value.replace(/^\s+/, '');
    var ok = field.checkValidity();
    var box = errorBox(field);
    if (box) box.textContent = ok ? '' : (mensajes[field.name] || field.validationMessage);
    field.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }

  Array.prototype.forEach.call(form.elements, function (field) {
    field.addEventListener('blur', function () { if (field.value || field.type === 'checkbox') validar(field); });
    field.addEventListener('input', function () { if (field.getAttribute('aria-invalid') === 'true') validar(field); });
    field.addEventListener('change', function () { if (field.type === 'checkbox' || field.tagName === 'SELECT') validar(field); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var primeroInvalido = null;
    Array.prototype.forEach.call(form.elements, function (field) {
      if (!validar(field) && !primeroInvalido) primeroInvalido = field;
    });
    if (primeroInvalido) {
      primeroInvalido.focus();
      status.className = 'form-status error';
      status.textContent = 'Revisa los campos marcados.';
      return;
    }

    if (form.action.indexOf('TU_ID_FORMSPREE') !== -1) {
      status.className = 'form-status error';
      status.textContent = 'El formulario aún no está conectado (falta configurar el ID de Formspree).';
      return;
    }

    button.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Enviando…';

    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      form.reset();
      status.className = 'form-status ok';
      status.textContent = '¡Registro completado! Te contactaremos pronto.';
    }).catch(function () {
      status.className = 'form-status error';
      status.textContent = 'No se pudo enviar el registro. Inténtalo de nuevo en unos minutos.';
    }).finally(function () {
      button.disabled = false;
    });
  });
})();
