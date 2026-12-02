import Header from './components/Header/Header';
import LoginPage from './pages/LoginPage/LoginPage';

export default function App() {
  return (
    <>
      <Header />
      <main className="container">
        <LoginPage />
      </main>
    </>
  );
}
