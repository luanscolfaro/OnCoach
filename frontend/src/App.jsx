import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";

import AppShell from "./components/AppShell";

import Login from "./pages/Login";
import Register from "./pages/Register";

import Dashboard from "./pages/Dashboard";
import Exercises from "./pages/Exercises";
import StudentExercises from "./pages/StudentExercises";

import PersonalTraining from "./pages/PersonalTraining";
import StudentTodayTraining from "./pages/StudentTodayTraining";
import StudentWeeklyTraining from "./pages/StudentWeeklyTraining";

import PersonalStudentLogs from "./pages/PersonalStudentLogs";
import StudentMyLogs from "./pages/StudentMyLogs";
import StudentProgress from "./pages/StudentProgress";

import Profile from "./pages/Profile";
import Chat from "./pages/Chat";
import UserProfile from "./pages/UserProfile";

function ShellRoute({ children }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/" element={<ShellRoute><Dashboard /></ShellRoute>} />

          {/* PERFIL / CHAT */}
          <Route path="/profile" element={<ShellRoute><Profile /></ShellRoute>} />
          <Route path="/users/:id" element={<ShellRoute><UserProfile /></ShellRoute>} />
          <Route path="/chat" element={<ShellRoute><Chat /></ShellRoute>} />

          {/* PERSONAL */}
          <Route path="/exercises" element={<ShellRoute><Exercises /></ShellRoute>} />
          <Route path="/personal-training" element={<ShellRoute><PersonalTraining /></ShellRoute>} />
          <Route path="/personal-logs" element={<ShellRoute><PersonalStudentLogs /></ShellRoute>} />

          {/* ALUNO */}
          <Route path="/student-exercises" element={<ShellRoute><StudentExercises /></ShellRoute>} />
          <Route path="/my-training" element={<ShellRoute><StudentTodayTraining /></ShellRoute>} />
          <Route path="/my-week" element={<ShellRoute><StudentWeeklyTraining /></ShellRoute>} />
          <Route path="/my-logs" element={<ShellRoute><StudentMyLogs /></ShellRoute>} />
          <Route path="/my-progress" element={<ShellRoute><StudentProgress /></ShellRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
