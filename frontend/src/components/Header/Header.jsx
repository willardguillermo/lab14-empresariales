import { Link, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import useCart from '../../hooks/useCart';
import './Header.css';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { count } = useCart();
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
          <NavLink to="/carrito" className="header__link header__cart">
            Carrito <span className="header__badge" aria-label={`${count} artículos`}>{count}</span>
          </NavLink>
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
