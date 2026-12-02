import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import './Header.css';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__brand">Tienda DAE</Link>
        <nav className="header__nav">
          <NavLink to="/" end className="header__link">Catálogo</NavLink>
          <NavLink to="/carrito" className="header__link">Carrito</NavLink>
          {isAuthenticated && <NavLink to="/mis-pedidos" className="header__link">Mis pedidos</NavLink>}
        </nav>
        <div className="header__user">
          {isAuthenticated ? (
            <>
              <span className="header__name" title={user.username}>{user.full_name}</span>
              <button type="button" className="btn btn--ghost" onClick={handleLogout}>Salir</button>
            </>
          ) : (
            <Link to="/ingresar" className="btn btn--primary">Ingresar</Link>
          )}
        </div>
      </div>
    </header>
  );
}
