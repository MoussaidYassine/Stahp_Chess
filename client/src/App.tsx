import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import LobbyDetail from './pages/LobbyDetail';
import CustomGameDetail from './pages/CustomGameDetail';
import CreateGame from './pages/CreateGame';
import Game from './pages/Game';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <>
      <Navbar />
      <div style={{ paddingTop: 56 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/lobbies/:id" element={<LobbyDetail />} />
          <Route path="/custom-games/:id" element={<CustomGameDetail />} />
          <Route path="/create" element={<CreateGame />} />
          <Route path="/game/:lobbyId" element={<Game />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </>
  );
}
