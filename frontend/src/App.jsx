import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import SiteProvider from './context/SiteProvider';
import PortfolioProvider from './context/PortfolioProvider';
import { useSite } from './context/contexts';
import Layout from './components/Layout/Layout';
import Home from './pages/Home';
import Projects from './pages/Projects';
import Project from './pages/Project';
import Skills from './pages/Skills';
import Lookups from './pages/Lookups';
import NotFound from './pages/NotFound';
import { skillTypesAPI, supportStatusAPI } from './config/api';

const AdminOnly = ({ children }) => (useSite().isAdminMode ? children : <NotFound />);

const App = () => (
  <BrowserRouter>
    <SiteProvider>
      <PortfolioProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/applications" element={<Projects />} />
            <Route path="/applications/:key" element={<Project />} />
            <Route path="/projects" element={<Navigate to="/applications" replace />} />
            <Route path="/skills" element={<Skills />} />
            <Route
              path="/skill-types"
              element={
                <AdminOnly>
                  <Lookups
                    key="skill-types"
                    title="Skill types"
                    noun="skill type"
                    source="skillTypes"
                    nameField="skill_type"
                    keyField="skill_type_key"
                    usedBy="skills"
                    api={skillTypesAPI}
                  />
                </AdminOnly>
              }
            />
            <Route
              path="/support-status"
              element={
                <AdminOnly>
                  <Lookups
                    key="support-status"
                    title="Support statuses"
                    noun="support status"
                    source="statuses"
                    nameField="support_status"
                    keyField="support_status_key"
                    usedBy="projects"
                    api={supportStatusAPI}
                  />
                </AdminOnly>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </PortfolioProvider>
    </SiteProvider>
  </BrowserRouter>
);

export default App;
