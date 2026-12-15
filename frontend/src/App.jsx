import './App.css'
import { lazy, Suspense, useLayoutEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home, { PracticeSetup, StudentProfile, StudentProgress } from './pages/Home';
import Quiz from './pages/Quiz';
import StudentLayout from './pages/StudentLayout';
import Leaderboard from './pages/Leaderboard';
import Abacus from './pages/Abacus';
import BloodRelationsLesson from './pages/BloodRelationsLesson';

const AptitudeTopicLesson = lazy(() => import('./pages/AptitudeTopicLesson'));

function App() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/home" element={<StudentLayout />}>
          <Route index element={<Home />} />
          <Route path="practice/:modeId" element={<PracticeSetup />} />
          <Route path="practice/:modeId/quiz" element={<Quiz />} />
          <Route path="progress" element={<StudentProgress />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="abacus" element={<Abacus />} />
          <Route path="lessons/blood-relations" element={<BloodRelationsLesson />} />
          <Route
            path="lessons/:topicId"
            element={
              <Suspense fallback={<p role="status" className="p-4 text-sm text-slate-600">Loading lesson…</p>}>
                <AptitudeTopicLesson />
              </Suspense>
            }
          />
        </Route>
      </Routes>
    </div>
  );
}

export default App
