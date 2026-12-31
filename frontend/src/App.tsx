import { useState, useEffect, lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { apiGetRecords, apiDeleteRecord, apiVerifyEmail } from './api/client';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { PageTransition, NeuralPortalTransition } from './components/three/MotionPrimitives';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const EEGAnalysisPage = lazy(() => import('./pages/EEGAnalysisPage').then((m) => ({ default: m.EEGAnalysisPage })));
const SignalVisualizationPage = lazy(() => import('./pages/SignalVisualizationPage').then((m) => ({ default: m.SignalVisualizationPage })));
const ResultsPage = lazy(() => import('./pages/ResultsPage').then((m) => ({ default: m.ResultsPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const PatientsPage = lazy(() => import('./pages/PatientsPage').then((m) => ({ default: m.PatientsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
import type {
  AnalysisRecord,
  AnalysisResultDetails,
  PageView,
} from './types';
import {
  INITIAL_RECORDS,
  SAMPLE_RESULT_CLASS_A,
  SAMPLE_RESULT_CLASS_B,
} from './data/sampleData';

// ── App shell wired with auth ─────────────────────────────────────────────────

function AppShell() {
  const { user, isLoading, isAuthenticated, logout, refreshUser } = useAuth();

  // Page routing
  const [currentPage, setCurrentPage] = useState<PageView>('landing');
  const [showAuth, setShowAuth] = useState(false);
  const [isPortalActive, setIsPortalActive] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Analysis state
  const [records, setRecords] = useState<AnalysisRecord[]>(INITIAL_RECORDS);
  const [dbRecordMeta, setDbRecordMeta] = useState<Record<string, any>>({});
  const [currentResult, setCurrentResult] = useState<AnalysisResultDetails>(SAMPLE_RESULT_CLASS_A);
  const [uploadedWaveforms, setUploadedWaveforms] = useState<Record<string, number[]> | null>(null);
  const [selectedSubjectForAnalysis, setSelectedSubjectForAnalysis] = useState<{
    subjectId: string;
    age: number;
    gender: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [verificationBanner, setVerificationBanner] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Handle ?verify=<token> and ?action=login links from emails
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get('verify');
    const action = params.get('action');

    if (verifyToken) {
      window.history.replaceState({}, '', window.location.pathname);
      (async () => {
        const res = await apiVerifyEmail(verifyToken);
        if (res.error) {
          setVerificationBanner({ ok: false, message: res.error });
          showToast(res.error);
        } else {
          await refreshUser();
          setVerificationBanner({
            ok: true,
            message: res.message || 'Email verified successfully.',
          });
          showToast(res.message || 'Email verified successfully.');
        }
      })();
    } else if (action === 'login') {
      window.history.replaceState({}, '', window.location.pathname);
      setShowAuth(true);
    }
  }, [refreshUser]);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated) {
      setRecords(INITIAL_RECORDS);
      setDbRecordMeta({});
      return;
    }

    (async () => {
      const { records: dbRows, error } = await apiGetRecords();
      if (cancelled || error || !dbRows.length) return;

      const metaMap: Record<string, any> = {};
      const mapped: AnalysisRecord[] = dbRows.map((row: any) => {
        const id = String(row.record_id || `REC-${row.id}`);
        metaMap[id] = row;
        const label = String(row.predicted_label || '');
        const isDecline =
          label === 'Cognitive Decline' || label === 'Demented' || label === 'Converted';
        const isNormal = label === 'Nondemented';
        return {
          id,
          subjectId: String(row.subject_id || 'SUB-ANON'),
          date: String(row.created_at || '').slice(0, 16),
          duration: '10 min',
          samplingRate: 256,
          channelsCount: 16,
          status: 'Completed',
          result: isDecline ? 'Model Class B' : isNormal ? 'Model Class A' : 'Requires Review',
          confidence: typeof row.confidence === 'number' ? row.confidence : 0.9,
          modelName: 'Random Forest (OASIS-2)',
          notes: row.interpretation || undefined,
        };
      });

      setDbRecordMeta(metaMap);
      setRecords((prev) => {
        const seen = new Set(mapped.map((m) => m.id));
        const remaining = prev.filter((p) => !seen.has(p.id));
        return [...mapped, ...remaining];
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ── Auth handlers ───────────────────────────────────────────────────────────

  const handleExplorePlatform = (targetPage: PageView = 'dashboard') => {
    setIsPortalActive(true);
    setTimeout(() => {
      setCurrentPage(targetPage);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setTimeout(() => setIsPortalActive(false), 320);
    }, 260);
  };

  const handleAuthSuccess = () => {
    setShowAuth(false);
    setCurrentPage('dashboard');
    showToast(`Welcome back, ${user?.name ?? 'Researcher'}!`);
  };

  const handleLogout = async () => {
    await logout();
    setCurrentPage('landing');
    showToast('You have been signed out.');
  };

  // ── Analysis handlers ───────────────────────────────────────────────────────

  const handleAnalysisComplete = (
    result: AnalysisResultDetails,
    waveforms?: Record<string, number[]> | null
  ) => {
    setCurrentResult(result);
    if (waveforms && Object.keys(waveforms).length > 0) {
      setUploadedWaveforms(waveforms);
    }
    const newRecord: AnalysisRecord = {
      id: result.recordId,
      subjectId: result.subjectId,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      duration: '10 min',
      samplingRate: 256,
      channelsCount: 16,
      status: 'Completed',
      result: result.predictedClass,
      confidence: result.confidenceScore,
      modelName: result.modelUsed,
      notes: result.classDescription,
    };
    setRecords((prev) => [newRecord, ...prev]);
    showToast(`Analysis completed for ${result.subjectId}!`);
    setCurrentPage('results');
  };

  const handleSelectRecord = (record: AnalysisRecord) => {
    const dbMeta = dbRecordMeta[record.id];
    const base = record.result === 'Model Class B' ? SAMPLE_RESULT_CLASS_B : SAMPLE_RESULT_CLASS_A;
    if (dbMeta) {
      const probs = dbMeta.probabilities || {};
      const classA = typeof probs.Nondemented === 'number' ? probs.Nondemented : base.classProbabilities.classA;
      const classB =
        typeof probs['Cognitive Decline'] === 'number'
          ? probs['Cognitive Decline']
          : 1 - classA;
      setCurrentResult({
        ...base,
        recordId: record.id,
        subjectId: record.subjectId,
        age: typeof dbMeta.age === 'number' ? dbMeta.age : base.age,
        gender: dbMeta.gender || base.gender,
        date: record.date || base.date,
        modelUsed: record.modelName || base.modelUsed,
        predictedClass: record.result,
        confidenceScore: record.confidence,
        classProbabilities: { classA, classB },
        interpretation: dbMeta.interpretation || base.interpretation,
      });
      return;
    }
    setCurrentResult({ ...base, recordId: record.id, subjectId: record.subjectId });
  };

  const handleDeleteRecord = async (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    if (isAuthenticated && dbRecordMeta[id]) {
      await apiDeleteRecord(id);
    }
    showToast(`Record ${id} deleted.`);
  };

  const handleSelectSubject = (subjectId: string, age: number, gender: string) => {
    setSelectedSubjectForAnalysis({ subjectId, age, gender });
    showToast(`Loaded ${subjectId} (${age}y, ${gender}) into analysis station.`);
  };

  // ── Route mapping ───────────────────────────────────────────────────────────

  const pageTitles: Record<PageView, string> = {
    landing: 'Home',
    dashboard: 'Clinical Overview & Surveillance',
    analysis: 'EEG Signal Conditioning & ML Pipeline',
    visualization: '10-20 Electrophysiological Waveform Station',
    results: 'Spectral Biomarkers & Classification Results',
    history: 'Longitudinal Analysis Archive',
    patients: 'Research Cohort Registry',
    about: 'Scientific Foundations & Ethical Safeguards',
    settings: 'Signal Filtering & Engine Parameters',
    admin: 'Institutional Access Governance & Audit Console',
    profile: 'Investigator Profile & Credentials',
  };

  if (currentPage === 'landing') {
    return (
      <>
        <LandingPage
          onExplorePlatform={handleExplorePlatform}
          onSignIn={() => setShowAuth(true)}
          isAuthenticated={isAuthenticated}
        />
        <NeuralPortalTransition active={isPortalActive} />
        {showAuth && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/40 backdrop-blur-xs p-4">
            <AuthPage
              onCancel={() => setShowAuth(false)}
              onSuccess={handleAuthSuccess}
            />
          </div>
        )}
        {verificationBanner && (
          <div className="fixed top-20 right-6 z-50 max-w-md animate-in slide-in-from-top duration-200">
            <div
              className="p-4 shadow-md text-xs font-['Inter',sans-serif] flex items-start justify-between gap-3"
              style={{
                backgroundColor: verificationBanner.ok ? '#F3E8FF' : '#FCE7F3',
                border: `1px solid ${verificationBanner.ok ? '#7C3AED' : '#06B6D4'}`,
                color: verificationBanner.ok ? '#18181B' : '#6D28D9',
              }}
            >
              <div>
                <div className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider font-semibold mb-1">
                  {verificationBanner.ok ? 'Email Verified' : 'Verification Failed'}
                </div>
                <p>{verificationBanner.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setVerificationBanner(null)}
                className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className="flex min-h-screen relative"
      style={{
        background:
          'radial-gradient(circle at 10% 15%, rgba(6, 182, 212, 0.14) 0%, transparent 42%), radial-gradient(circle at 88% 18%, rgba(236, 72, 153, 0.13) 0%, transparent 44%), radial-gradient(circle at 50% 88%, rgba(139, 92, 246, 0.15) 0%, transparent 48%), linear-gradient(135deg, #F8F7FC 0%, #DFECFF 38%, #ECE1FF 72%, #FCE4F3 100%)',
        color: '#18181B',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Editorial Navigation Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={(page) => {
          setCurrentPage(page);
          setMobileMenuOpen(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleLogout}
        user={user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          pageTitle={pageTitles[currentPage] || 'Workstation'}
          user={user}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        />

        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 overflow-y-auto">
          <PageTransition routeKey={currentPage}>
            <Suspense
              fallback={
                <div className="p-10 text-center text-xs font-['JetBrains_Mono',monospace] text-[#4B5563]">
                  Loading workstation module...
                </div>
              }
            >
            {currentPage === 'dashboard' && (
            <DashboardPage
              records={records}
              onNavigatePage={(p) => setCurrentPage(p)}
              onSelectRecord={(r) => {
                handleSelectRecord(r);
                setCurrentPage('results');
              }}
            />
          )}

          {currentPage === 'analysis' && (
            <EEGAnalysisPage
              onAnalysisComplete={handleAnalysisComplete}
              onNavigatePage={(p) => setCurrentPage(p)}
              initialSubject={selectedSubjectForAnalysis}
            />
          )}

          {currentPage === 'visualization' && (
            <SignalVisualizationPage
              onNavigatePage={(p) => setCurrentPage(p)}
              uploadedWaveforms={uploadedWaveforms}
            />
          )}

          {currentPage === 'results' && (
            <ResultsPage
              result={currentResult}
              onNavigatePage={(p) => setCurrentPage(p)}
            />
          )}

          {currentPage === 'history' && (
            <HistoryPage
              records={records}
              onSelectRecord={(r) => {
                handleSelectRecord(r);
                setCurrentPage('results');
              }}
              onDeleteRecord={handleDeleteRecord}
              onNavigatePage={(p) => setCurrentPage(p)}
            />
          )}

          {currentPage === 'patients' && (
            <PatientsPage
              onNavigatePage={(p) => setCurrentPage(p)}
              onSelectSubject={handleSelectSubject}
            />
          )}

          {currentPage === 'about' && (
            <AboutPage onNavigatePage={(p) => setCurrentPage(p)} />
          )}

            {currentPage === 'settings' && <SettingsPage />}

            {currentPage === 'admin' && (
              user?.role === 'admin' ? (
                <AdminDashboardPage />
              ) : (
                <div className="p-8 text-center text-xs text-[#6D28D9] bg-[#FCE7F3] border border-[#06B6D4]">
                  Access Denied: Institutional administrator privileges required.
                </div>
              )
            )}

            {currentPage === 'profile' && <ProfilePage />}
            </Suspense>
          </PageTransition>
        </main>
        <NeuralPortalTransition active={isPortalActive} />
      </div>

      {/* Authentication Modal */}
      {showAuth && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/40 backdrop-blur-xs p-4">
          <AuthPage
            onCancel={() => setShowAuth(false)}
            onSuccess={handleAuthSuccess}
          />
        </div>
      )}

      {/* Editorial Toast Banner */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom duration-200">
          <div
            className="flex items-center gap-3 px-4 py-2.5 shadow-md text-xs font-['Inter',sans-serif]"
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #7C3AED',
              color: '#18181B',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: '#7C3AED' }}
            />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
export default App;
