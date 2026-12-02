import useAuth from '../../hooks/useAuth';
import './Header.css';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="header">
      <div className="container header__inner">
        <span className="header__brand">Tienda DAE</span>
        <div className="header__user">
          {isAuthenticated ? (
            <>
              <span className="header__name" title={user.username}>{user.full_name}</span>
              <button type="button" className="btn btn--ghost" onClick={logout}>Salir</button>
            </>
          ) : (
            <span className="header__guest">Sin sesión</span>
          )}
        </div>
      </div>
    </header>
  );
}
