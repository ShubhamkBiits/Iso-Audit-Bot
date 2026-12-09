import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import type { ReactNode } from 'react';
import type { Permission } from '../auth/permissions';
import Shell from './Shell';
import Login from '../features/dashboard/Login';
import Dashboard from '../features/dashboard/Dashboard';
import Upload from '../features/upload/Upload';
import Documents from '../features/documents/Documents';
import Gaps from '../features/gaps/Gaps';
import Edits from '../features/edits/Edits';
import Assistant from '../features/assistant/Assistant';
import Remediation from '../features/remediation/Remediation';
import Reports from '../features/reports/Reports';
import Organisation from '../features/organisation/Organisation';
import Users from '../features/users/Users';
import Standards from '../features/standards/Standards';
import System from '../features/system/System';
function Permit({ permission, children }: { permission: Permission; children: ReactNode }) {
    const { can } = useAuth();
    return can(permission) ? <>{children}</> : <Navigate to="/dashboard" replace />
}
export default function App() {
    const { user } = useAuth();
    return <Routes><Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
    <Route element={user ? <Shell /> : <Navigate to="/login" replace />}>
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/upload" element={<Permit permission="documents:write"><Upload /></Permit>} />
    <Route path="/documents" element={<Documents />} />
    <Route path="/gaps" element={<Gaps />} />
    <Route path="/edits" element={<Permit permission="findings:read"><Edits /></Permit>} />
    <Route path="/assistant" element={<Permit permission="chat:use"><Assistant /></Permit>} />
    <Route path="/remediation" element={<Remediation />} />
    <Route path="/reports" element={<Permit permission="reports:export"><Reports /></Permit>} />
    <Route path="/organisation" element={<Organisation />} />
    <Route path="/users" element={<Permit permission="users:manage"><Users /></Permit>} />
    <Route path="/standards" element={<Permit permission="settings:write"><Standards /></Permit>} />
    <Route path="/system" element={<Permit permission="settings:write"><System /></Permit>} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Route>
</Routes>
}
