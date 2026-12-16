import { useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Password field with a show/hide toggle. Hidden by default; only the user's
 * tap reveals it. The toggle is type="button" so it never submits the form,
 * and it only flips the input's type: the value is never copied, stored or
 * logged anywhere. Focus and cursor position are kept when toggling.
 */
export default function PasswordInput({ className = '', ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  function toggle() {
    const el = ref.current;
    const start = el?.selectionStart;
    const end = el?.selectionEnd;
    const hadFocus = document.activeElement === el;
    setVisible((v) => !v);
    requestAnimationFrame(() => {
      if (!el || !hadFocus) return;
      el.focus();
      if (start != null) el.setSelectionRange(start, end);
    });
  }

  const label = visible ? 'Fshih fjalëkalimin' : 'Shfaq fjalëkalimin';

  return (
    <span className={`password-field ${className}`.trim()}>
      <input ref={ref} {...inputProps} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="password-toggle"
        onClick={toggle}
        onMouseDown={(e) => e.preventDefault()}
        aria-label={label}
        aria-pressed={visible}
        title={label}
      >
        {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </span>
  );
}
