const SEQUENCES = [
  '0123456789',
  'abcdefghijklmnopqrstuvwxyz',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
];

function hasSequentialRun(lower) {
  for (const seq of SEQUENCES) {
    const rev = seq.split('').reverse().join('');
    for (let i = 0; i <= seq.length - 4; i++) {
      const fwd = seq.slice(i, i + 4);
      const bwd = rev.slice(i, i + 4);
      if (lower.includes(fwd) || lower.includes(bwd)) {
        return true;
      }
    }
  }
  return false;
}

export function evaluatePasswordRules(password = '', username = '', email = '') {
  const lower = password.toLowerCase();
  const cleanUser = (username || '').trim().toLowerCase();
  const cleanEmail = (email || '').trim().toLowerCase();
  const localPart = cleanEmail.includes('@') ? cleanEmail.split('@')[0] : cleanEmail;

  const containsUser = cleanUser.length >= 3 && lower.includes(cleanUser);
  const containsEmail = localPart.length >= 3 && lower.includes(localPart);

  const rules = [
    {
      key: 'length',
      label: 'Mínimo 8 caracteres (máx. 100)',
      passed: password.length >= 8 && password.length <= 100 && !/\s/.test(password),
    },
    {
      key: 'case',
      label: 'Incluye mayúscula y minúscula',
      passed: /[A-Z]/.test(password) && /[a-z]/.test(password),
    },
    {
      key: 'digitSymbol',
      label: 'Incluye al menos un número y un símbolo (!@#$...)',
      passed: /\d/.test(password) && /[^A-Za-z0-9\s]/.test(password),
    },
    {
      key: 'noRepeatSeq',
      label: 'Sin caracteres repetidos (aaa, 111) ni secuencias (1234, abcd)',
      passed: password.length > 0 && !/(.)\1\1/i.test(password) && !hasSequentialRun(lower),
    },
    {
      key: 'noPersonal',
      label: 'No contiene tu usuario ni correo electrónico',
      passed: password.length > 0 && !containsUser && !containsEmail,
    },
  ];

  const passedCount = rules.filter((r) => r.passed).length;
  const allPassed = passedCount === rules.length;
  const scorePct = Math.round((passedCount / rules.length) * 100);

  let barColor = '#dc3545';
  if (passedCount >= 4 && !allPassed) barColor = '#f59f00';
  if (allPassed) barColor = '#2b8a3e';

  return { rules, allPassed, scorePct, barColor };
}

export default function PasswordChecklist({ password, username = '', email = '' }) {
  if (!password) return null;
  const { rules, scorePct, barColor } = evaluatePasswordRules(password, username, email);

  return (
    <div className="bg-white rounded-4 p-3 mb-3 border">
      <div className="pw-strength-track mb-2">
        <div
          className="pw-strength-fill"
          style={{ width: `${scorePct}%`, backgroundColor: barColor }}
        />
      </div>
      <div className="d-grid gap-1">
        {rules.map((r) => (
          <div
            key={r.key}
            className={`pw-rule-item ${r.passed ? 'text-success fw-semibold' : 'text-muted'}`}
          >
            <i className={`bi ${r.passed ? 'bi-check-circle-fill' : 'bi-circle'}`} />
            <span>{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
