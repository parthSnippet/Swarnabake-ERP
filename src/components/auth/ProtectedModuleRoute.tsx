import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { ROLE_PERMISSIONS } from '../../constants/permissions';
import { useErp } from '../../contexts/ErpContext';
import { ModuleKey } from '../../types/erp';

interface ProtectedModuleRouteProps {
  module?: ModuleKey;
  children: React.ReactNode;
}

export const ProtectedModuleRoute: React.FC<ProtectedModuleRouteProps> = ({ module, children }) => {
  const { currentUser, canAccess } = useErp();
  const location = useLocation();
  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (module && !canAccess(module)) {
    const fallbackRoute = ROLE_PERMISSIONS[currentUser.role].defaultRoute;
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 text-[#CF222E] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="text-sm text-slate-600 mt-2">
            Your current role (<span className="font-semibold text-slate-800">{currentUser.roleTitle}</span>) does not have permission to access the{' '}
            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">{module}</span> module.
          </p>
          <p className="text-xs text-slate-500 mt-3">
            Note: In this frontend demo, role permissions are simulated client-side. Production deployments enforce RBAC and facility scoping on the backend API.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(fallbackRoute)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1F6FEB] rounded-lg hover:bg-[#1a5fd0] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Authorized Workspace</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
