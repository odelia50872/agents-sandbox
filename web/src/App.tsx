import { Link, Navigate, Route, Routes } from "react-router";
import { HealthScreen } from "./screens/HealthScreen";
import { NotesScreen } from "./screens/NotesScreen";

export const App = () => (
  <>
    <nav>
      <Link to="/">Notes</Link> <Link to="/health">Health</Link>
    </nav>
    <main>
      <Routes>
        <Route path="/" element={<NotesScreen />} />
        <Route path="/health" element={<HealthScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  </>
);
