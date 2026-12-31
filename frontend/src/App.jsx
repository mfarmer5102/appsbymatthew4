import { Navigate, Route, Routes } from 'react-router-dom';
import SiteProvider from './context/SiteProvider';
import PortfolioProvider from './context/PortfolioProvider';
import Layout from './components/Layout/Layout';
import Home from './pages/Home';
import Projects from './pages/Projects';
import Project from './pages/Project';
import Skills from './pages/Skills';
import NotFound from './pages/NotFound';

/** `saved` is the data a deployed page was drawn from, if there is any. */
const App = ({ saved }) => (
  <SiteProvider>
    <PortfolioProvider saved={saved}>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/applications" element={<Projects />} />
          <Route path="/applications/:key" element={<Project />} />
          <Route path="/projects" element={<Navigate to="/applications" replace />} />
          <Route path="/skills" element={<Skills />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </PortfolioProvider>
  </SiteProvider>
);

export default App;
