import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./lib/AuthContext";
import { OrdersProvider } from "./lib/OrdersContext";
import { ToastProvider } from "./lib/toast";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Inventory from "./pages/Inventory";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Scanner from "./pages/Scanner";
import Reports from "./pages/Reports";
import StoreSettings from "./pages/StoreSettings";
import AccountSettings from "./pages/AccountSettings";

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <OrdersProvider>
          <HashRouter>
            <Routes>
              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<Dashboard />} />
                <Route path="/products" element={<Products />} />
                <Route path="/inventory" element={<Inventory />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/orders/:id" element={<OrderDetail />} />
                <Route path="/tickets" element={<Scanner />} />
                <Route path="/scanner" element={<Navigate to="/tickets" replace />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<StoreSettings />} />
                <Route path="/account" element={<AccountSettings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </HashRouter>
        </OrdersProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
