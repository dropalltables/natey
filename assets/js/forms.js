// Contact and newsletter forms: inline validation, fetch submission, PostHog events.
// Events are prefixed with the form's data-form value: contact_*, subscribe_*.
// Fields are prefilled from matching query parameters, e.g. /contact/?message=hi.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FAILED = 'something went wrong. try again?';

const track = (event, properties) => window.posthog?.capture?.(event, properties);
const haptic = (pattern) => window.haptics?.trigger(pattern);

function startRecording() {
  const posthog = window.posthog;
  if (posthog && !posthog.sessionRecordingStarted?.()) posthog.startSessionRecording?.();
}

function errorFor(field) {
  const value = field.value.trim();
  if (!value) return { code: 'required', text: `${field.name} is required` };
  if (field.type === 'email' && !EMAIL.test(value)) return { code: 'invalid_email', text: 'not a valid email' };
  return null;
}

function setup(form) {
  const kind = form.dataset.form;
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.form-status');
  const label = button.textContent;
  const fields = [...form.querySelectorAll('input:not([type="hidden"]), textarea')];
  const touched = new Set();
  const focused = new Set();
  const timers = new Map();
  let startedAt = null;

  const params = new URLSearchParams(location.search);
  for (const field of fields) {
    const value = params.get(field.name);
    if (value !== null) field.value = value;
  }

  // Shows the field's state and returns whether it is valid.
  function render(field) {
    const hint = document.getElementById(field.getAttribute('aria-describedby'));
    const error = touched.has(field.name) ? errorFor(field) : null;
    field.classList.toggle('invalid', Boolean(error));
    field.classList.toggle('valid', touched.has(field.name) && !error);
    if (error) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    hint.textContent = error ? error.text : '';
    if (error) track(`${kind}_validation_error`, { field: field.name, error: error.code });
    return !error;
  }

  const isField = (el) => fields.includes(el);

  form.addEventListener('focusin', (event) => {
    if (!isField(event.target)) return;
    startRecording();
    startedAt ??= Date.now();
    const name = event.target.name;
    if (focused.has(name)) return;
    focused.add(name);
    track(`${kind}_field_focused`, { field_name: name });
  });

  form.addEventListener('input', (event) => {
    const field = event.target;
    if (!isField(field)) return;
    touched.add(field.name);
    clearTimeout(timers.get(field));
    if (field.classList.contains('invalid')) render(field);
    else timers.set(field, setTimeout(() => render(field), 400));
  });

  form.addEventListener('focusout', (event) => {
    const field = event.target;
    if (!isField(field)) return;
    clearTimeout(timers.get(field));
    if (field.value.trim()) touched.add(field.name);
    render(field);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    startRecording();
    for (const field of fields) touched.add(field.name);
    const invalid = fields.filter((field) => !render(field)).map((field) => field.name);
    if (invalid.length) {
      track(`${kind}_form_submit_blocked`, { invalid_fields: invalid });
      haptic('error');
      return;
    }

    const submittedAt = Date.now();
    const data = new FormData(form);
    button.disabled = true;
    button.textContent = form.dataset.pending;
    status.textContent = '';

    try {
      const response = await fetch(form.action, { method: 'POST', body: data });
      if (!response.ok) {
        status.textContent = FAILED;
        track(`${kind}_form_error`, { status: response.status });
        haptic('error');
        return;
      }

      status.textContent = form.dataset.success;
      haptic('success');
      const message = data.get('message');
      track(`${kind}_form_submitted`, {
        ...(message === null ? {} : { message_length: message.length }),
        time_to_submit_seconds: startedAt ? Math.round((submittedAt - startedAt) / 1000) : null,
        session_replay_url: window.posthog?.get_session_replay_url?.({ withTimestamp: true }),
      });
      const email = data.get('email')?.trim();
      const name = data.get('name')?.trim();
      if (email) {
        window.posthog?.identify?.(email, name ? { name, email } : { email }, {
          [`first_${kind}_at`]: new Date().toISOString(),
        });
      }

      form.reset();
      touched.clear();
      focused.clear();
      startedAt = null;
      fields.forEach(render);
      window.turnstile?.reset();
    } catch (error) {
      status.textContent = FAILED;
      track(`${kind}_form_error`, { error: error.message || 'network_error' });
      haptic('error');
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });

  fields.forEach(render);
  button.disabled = false;
}

document.querySelectorAll('form[data-form]').forEach(setup);
