import { Navigate, Route, Routes } from 'react-router-dom';

import AlbumPage from './pages/AlbumPage.tsx';
import GamePage from './pages/GamePage.tsx';
import ParentsLayout from './pages/ParentsLayout.tsx';
import ParentsPage from './pages/ParentsPage.tsx';
import RewardPage from './pages/RewardPage.tsx';
import SelectionPage from './pages/SelectionPage.tsx';
import StartPage from './pages/StartPage.tsx';
import TryPage from './pages/TryPage.tsx';

/** Hash routes: they need no server configuration and work from file://. */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartPage />} />
      <Route path="/spiele" element={<SelectionPage />} />
      <Route path="/spiel" element={<GamePage />} />
      <Route path="/geschafft" element={<RewardPage />} />
      <Route path="/album" element={<AlbumPage />} />
      <Route path="/eltern" element={<ParentsLayout />}>
        <Route index element={<ParentsPage />} />
        <Route path="frage/:id" element={<TryPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
