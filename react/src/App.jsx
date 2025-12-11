import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import { SocketProvider } from "./context/SocketContext";
import { ToastProvider } from "./context/ToastContext";
import ChatPage from "./pages/ChatPage";
import FeatureDisabled from "./pages/FeatureDisabled";
import NotFound from "./pages/NotFound";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminRoute from "./components/admin/AdminRoute";
import AuctionListPage from "./pages/AuctionListPage";
import AuctionDetailPage from "./pages/AuctionDetailPage";

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AdminAuthProvider>
          <SocketProvider>
            <Routes>
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/auction" element={<AuctionListPage />} />
              <Route path="/auction/:auctionId" element={<AuctionDetailPage />} />
              <Route path="/feature-disabled" element={<FeatureDisabled />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/dashboard"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route path="/" element={<Navigate to="/chat" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </SocketProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
