import { useState } from 'react';
import { useNakama } from './hooks/useNakama';
import { Home } from './pages/Home';

function App() {
  const { session, socket, loading, error, connect } = useNakama();
  const [username, setUsername] = useState('');
  const [showLogin, setShowLogin] = useState(true);

  const handleStart = async () => {
    await connect(username || undefined);
    setShowLogin(false);
  };

  if (showLogin && !session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl shadow-lg p-8 space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-800">Tic Tac Toe</h1>
            <p className="text-gray-500 mt-1">Multiplayer</p>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Nickname (optional)</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
              placeholder="Enter your nickname"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              maxLength={20}
            />
          </div>
          <button
            onClick={handleStart}
            disabled={loading}
            className="w-full py-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Connecting...' : 'Play'}
          </button>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        </div>
      </div>
    );
  }

  if (loading || !session || !socket) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      <header className="text-center py-4 border-b bg-white/80 backdrop-blur">
        <h1 className="text-xl font-bold text-gray-800">Tic Tac Toe</h1>
      </header>
      <main className="py-6">
        <Home session={session} socket={socket} />
      </main>
    </div>
  );
}

export default App;
