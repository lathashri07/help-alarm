import { Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import { FlowProvider } from './features/auth/FlowProvider.jsx';
import { GuestOnly, RequireAuth } from './features/auth/guards.jsx';
import Placeholder from './pages/Placeholder.jsx';
import { routes } from './routes.js';
import { screens } from './screens.js';

function page(r) {
  const Screen = screens[r.id];
  return Screen ? <Screen /> : <Placeholder id={r.id} title={r.title} />;
}
const byArea = (area) => routes.filter((r) => r.area === area);
const toRoute = (r) => <Route key={r.id} path={r.path} element={page(r)} />;

export default function App() {
  return (
    <FlowProvider>
      <Routes>
        <Route element={<GuestOnly />}>{byArea('guest').map(toRoute)}</Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>{byArea('app').map(toRoute)}</Route>
          {[...byArea('onboarding'), ...byArea('alert')].map(toRoute)}
        </Route>

        {/* What your contacts see: no login, no shell. */}
        {byArea('public').map(toRoute)}

        <Route path="*" element={<Placeholder id="-" title="Page not found" />} />
      </Routes>
    </FlowProvider>
  );
}
