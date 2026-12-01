import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Login() {
  const { user, loading, login } = useAuth();
  const [error, setError] = useState('');
  if (!loading && user) return <Navigate to="/" replace />;

  const handle = async () => {
    setError('');
    try {
      await login();
    } catch (e) {
      setError('No se pudo iniciar sesión: ' + (e.code || e.message));
    }
  };

  return (
    <div className="login">
      <div className="logo">🥁</div>
      <h1>AlToque</h1>
      <p className="slogan">Sin vueltas. Sin chat. Solo tocar.</p>
      <p className="muted">Encontrá o publicá turnos de ensayo y reemplazos urgentes. La sala la paga siempre la banda.</p>
      <button className="btn btn-big" onClick={handle}>Continuar con Google</button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
