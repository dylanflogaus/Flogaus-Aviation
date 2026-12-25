import { Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { About } from "./pages/About";
import { Contact } from "./pages/Contact";
import { Booking } from "./pages/Booking";
import { FlightInstructionN57 } from "./pages/FlightInstructionN57";
import { NotFound } from "./pages/NotFound";
import { BookingsPage } from "./pages/BookingsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { FlightLogsPage } from "./pages/FlightLogsPage";
import { ForgotPassword } from "./pages/ForgotPassword";
import { Login } from "./pages/Login";
import { Onboarding } from "./pages/Onboarding";
import { ResetPassword } from "./pages/ResetPassword";
import { Signup } from "./pages/Signup";
import { SyllabusPage } from "./pages/SyllabusPage";
import { DashboardLayout } from "./components/DashboardLayout";
import { ProtectedRoute, PublicOnlyRoute } from "./components/ProtectedRoute";
import { isPilotDashboardEnabled } from "./lib/features";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/flight-instruction-n57"
          element={<FlightInstructionN57 />}
        />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/booking" element={<Booking />} />
        {isPilotDashboardEnabled ? (
          <>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/dashboard/syllabus" element={<SyllabusPage />} />
                <Route path="/dashboard/flights" element={<FlightLogsPage />} />
                <Route path="/dashboard/bookings" element={<BookingsPage />} />
              </Route>
            </Route>
          </>
        ) : null}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
