import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="page-head">
      <h1>Página no encontrada</h1>
      <Link to="/">Ir al catálogo</Link>
    </section>
  );
}
