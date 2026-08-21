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
import QuoteRequests from './pages/QuoteRequests';
import LeadDetailsPage from './pages/LeadDetailsPage';
import CustomerChat from './pages/CustomerChat';

import { Toaster } from 'react-hot-toast';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <NotificationProvider>
      <Toaster position="top-right" />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/share/catalog/:recommendationId" element={<ShareCatalog />} />
          <Route path="/dashboard/:trackingCode" element={<EmailLandingPage />} />
          <Route path="/email/landing/:trackingCode" element={<EmailLandingPage />} />
          <Route path="/chat/:token" element={<CustomerChat />} />

          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="customers" element={<Customers />} />
            <Route path="recommendations" element={<Recommendations />} />
            <Route path="pdf-generator" element={<PdfGenerator />} />
            <Route path="email-marketing" element={<EmailTemplatesPage />} />
            <Route path="create-new-campaign" element={<EmailTemplatesPage />} />
            <Route path="email-builder/:templateId" element={<EmailBuilder />} />
            <Route path="quotes" element={<QuoteRequests />} />
            <Route path="quotes/:id" element={<LeadDetailsPage />} />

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
