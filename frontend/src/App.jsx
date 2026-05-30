import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Groups from './pages/Groups.jsx';
import GroupDetail from './pages/GroupDetail.jsx';
import CycleDetail from './pages/CycleDetail.jsx';
import Reminders from './pages/Reminders.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/groupes" element={<Groups />} />
        <Route path="/groupes/:id" element={<GroupDetail />} />
        <Route path="/cycles/:id" element={<CycleDetail />} />
        <Route path="/rappels" element={<Reminders />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
