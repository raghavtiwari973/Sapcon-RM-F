import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { NotificationProvider } from './context/NotificationContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Customers from './pages/Customers';
import Recommendations from './pages/Recommendations';
import PdfGenerator from './pages/PdfGenerator';
import EmailMarketing from './pages/EmailMarketing';
import EmailLandingPage from './pages/EmailLandingPage';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import ShareCatalog from './pages/ShareCatalog';

import EmailBuilder from './pages/EmailBuilder';
import EmailTemplatesPage from './pages/CreateNewCampaign';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <NotificationProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/share/catalog/:recommendationId" element={<ShareCatalog />} />
          <Route path="/email/landing/:trackingCode" element={<EmailLandingPage />} />

          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="customers" element={<Customers />} />
            <Route path="recommendations" element={<Recommendations />} />
            <Route path="pdf-generator" element={<PdfGenerator />} />
            <Route path="email-marketing" element={<EmailMarketing />} />
            <Route path="create-new-campaign" element={<EmailTemplatesPage />} />
            <Route path="email-builder/:templateId" element={<EmailBuilder />} />

            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </NotificationProvider>
  );
}

export default App;
