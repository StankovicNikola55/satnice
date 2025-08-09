import { Outlet, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function AppLayout() {
  const { logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-gray-100 dark:bg-gray-900 text-white">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-800 p-4 space-y-4">
        <h2 className="text-xl font-bold mb-4">Satnice 💼</h2>
        <nav className="space-y-2">
          <Link to="/Radnici" className="block hover:underline">Radnici</Link>
          <Link to="/satnice" className="block hover:underline">Satnice</Link>
          <Link to="/izvestaji" className="block hover:underline">Izveštaji</Link>
        </nav>
        <button onClick={logout} className="mt-4 text-sm text-red-400 hover:underline">Logout</button>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
