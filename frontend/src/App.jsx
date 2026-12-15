import RoleGate from "./components/tests/RoleGate";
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

const TeacherLayout = lazy(() => import("./pages/teacher/TeacherLayout"));
const TeacherDashboard = lazy(() => import("./pages/teacher/TeacherDashboard"));
const TestEditor = lazy(() => import("./pages/teacher/TestEditor"));
const TeacherResults = lazy(() => import("./pages/teacher/TeacherResults"));
const StudentTest = lazy(() => import("./pages/StudentTest"));

function App() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return (
    <div className="App">
      <Suspense fallback={<p role="status" className="p-8">Loading page…</p>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<RoleGate role="student" />}>
            <Route path="/home" element={<StudentLayout />}>
              <Route index element={<Home />} />
              <Route path="practice/:modeId" element={<PracticeSetup />} />
              <Route path="practice/:modeId/quiz" element={<Quiz />} />
              <Route path="progress" element={<StudentProgress />} />
              <Route path="leaderboard" element={<Leaderboard />} />
              <Route path="profile" element={<StudentProfile />} />
              <Route path="abacus" element={<Abacus />} />
              <Route path="lessons/blood-relations" element={<BloodRelationsLesson />} />
              <Route path="lessons/:topicId" element={<AptitudeTopicLesson />} />
            </Route>

            <Route path="/tests" element={<StudentLayout />}>
              <Route path="join/:token" element={<StudentTest />} />
              <Route path="attempts/:attemptId" element={<StudentTest />} />
            </Route>
          </Route>
          <Route element={<RoleGate role="teacher" />}>
            <Route path="/teacher" element={<TeacherLayout />}>
              <Route path="dashboard" element={<TeacherDashboard />} />
              <Route path="tests" element={<TeacherDashboard />} />
              <Route path="create-test" element={<TestEditor />} />
              <Route path="tests/:testId" element={<TestEditor />} />
              <Route path="tests/:testId/results" element={<TeacherResults />} />
              <Route path="results" element={<TeacherDashboard />} />
              <Route path="profile" element={<StudentProfile />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </div>
  );
}

export default App
