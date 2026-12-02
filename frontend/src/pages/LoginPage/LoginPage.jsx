import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { describeError } from '../../services/api';
import './LoginPage.css';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Back to the screen that sent us here (a protected one), or to the catalog.
  const goTo = location.state?.from ?? '/';
  // Controlled form: React state is the single source of truth of each input.
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError('Escribe tu usuario y tu contraseña.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await login(form.username.trim(), form.password);
      navigate(goTo, { replace: true });
    } catch (err) {
      setError(describeError(err, 'No se pudo iniciar sesión.'));
      setForm((current) => ({ ...current, password: '' }));
    } finally {
      setSending(false);
    }
  };

  if (isAuthenticated && !sending) return <Navigate to={goTo} replace />;

  return (
    <section className="login">
      <form className="login__card" onSubmit={handleSubmit} noValidate>
        <h1 className="login__title">Ingresar</h1>
        <p className="login__hint">Usa la cuenta que te dieron en clase.</p>

        <label className="login__field">
          <span>Usuario</span>
          <input name="username" autoComplete="username" value={form.username} onChange={handleChange} autoFocus />
        </label>

        <label className="login__field">
          <span>Contraseña</span>
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange} />
        </label>

        {error && <p className="login__error" role="alert">{error}</p>}

        <button className="btn btn--primary" type="submit" disabled={sending}>
          {sending ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </section>
  );
}
