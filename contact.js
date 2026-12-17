const $ = id => document.getElementById(id);
const form = $('contact');

function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function check(id, message) {
    $('e-' + id).textContent = message;
    $(id).setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
}
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// pre-fill name and email for signed-in users (saves typing)
const user = PP.user();
if (user) { $('c-name').value = user.name; $('c-email').value = user.email; }

// live character counter
$('c-msg').addEventListener('input', () => { $('c-count').textContent = `${$('c-msg').value.length} / 500`; check('c-msg', ''); });
['c-name', 'c-email'].forEach(id => $(id).addEventListener('input', () => check(id, '')));

form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('c-name').value.trim();
    const email = $('c-email').value.trim();
    const msg = $('c-msg').value.trim();

    const ok = [
        check('c-name', name.length < 2 ? 'Please enter your name.' : ''),
        check('c-email', !emailOk(email) ? 'Enter a valid email like name@example.com.' : ''),
        check('c-msg', msg.length < 10 ? 'Please write at least 10 characters.' : msg.length > 500 ? 'Please keep it under 500 characters.' : '')
    ];
    if (ok.includes(false)) { document.querySelector('[aria-invalid="true"]')?.focus(); return; }

    const all = readJSON('pp_messages', []);
    all.push({ name, email, topic: $('c-topic').value, msg, at: new Date().toISOString() });
    try { localStorage.setItem('pp_messages', JSON.stringify(all)); } catch { }

    PP.award('feedback', 5, 'Thanks for your feedback!');
    form.hidden = true;
    $('sent').hidden = false;
});

$('another').onclick = () => {
    $('c-msg').value = ''; $('c-count').textContent = '0 / 500';
    $('sent').hidden = true; form.hidden = false; $('c-msg').focus();
};