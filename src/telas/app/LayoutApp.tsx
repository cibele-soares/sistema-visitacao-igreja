import { Outlet } from 'react-router-dom';
import { MenuApp } from './MenuApp';

export function LayoutApp() {
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <MenuApp />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Outlet />
      </div>
    </div>
  );
}
