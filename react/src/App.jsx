import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { ToastProvider } from "./context/ToastContext";
import ChatPage from "./pages/ChatPage";
import FeatureDisabled from "./pages/FeatureDisabled";
import NotFound from "./pages/NotFound";
import AuctionListPage from "./pages/AuctionListPage";
import AuctionDetailPage from "./pages/AuctionDetailPage";

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <Routes>
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/auction" element={<AuctionListPage />} />
            <Route path="/auction/:auctionId" element={<AuctionDetailPage />} />
            <Route path="/feature-disabled" element={<FeatureDisabled />} />
            <Route path="/" element={<Navigate to="/chat" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
