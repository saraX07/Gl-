import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../AuthContext";
import { BrandCapIcon } from "../components/Illustrations";
import {
  ConfirmationModal,
  ErrorMessage,
  LoadingSpinner,
  ProgressBar,
  QuestionCard,
  QuestionNavigation,
  QuizTimer,
} from "../components/student";
import {
  getAttempt,
  saveAttemptAnswer,
  shouldUseStudentMocks,
  startQuizAttempt,
  submitAttempt,
} from "../services/studentApi";

function mapSavedAnswers(savedAnswers) {
  const map = {};
  if (Array.isArray(savedAnswers)) {
    savedAnswers.forEach((item) => {
      if (item && item.question_id !== undefined && item.selected_choice_id !== null) {
        map[item.question_id] = item.selected_choice_id;
      }
    });
  } else if (savedAnswers && typeof savedAnswers === "object") {
    Object.entries(savedAnswers).forEach(([qId, cId]) => {
      if (cId !== null && cId !== undefined) {
        map[Number(qId)] = cId;
      }
    });
  }
  return map;
}

export default function TakeQuizPage() {
  const { attemptId, quizId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDemo } = useAuth();
  const useMock = shouldUseStudentMocks(isDemo);

  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saveStates, setSaveStates] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isWarningTime, setIsWarningTime] = useState(false);
  const [error, setError] = useState("");
  const [fatalStatus, setFatalStatus] = useState(null);

  const answersRef = useRef(answers);
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Suivi discret de l'alerte dernière minute basée sur expires_at serveur
  useEffect(() => {
    if (!attempt?.expires_at) return;
    const deadlineMs = new Date(attempt.expires_at).getTime();
    if (Number.isNaN(deadlineMs)) return;

    function checkWarning() {
      const remaining = Math.floor((deadlineMs - Date.now()) / 1000);
      setIsWarningTime(remaining > 0 && remaining <= 60);
    }

    checkWarning();
    const timer = setInterval(checkWarning, 1000);
    return () => clearInterval(timer);
  }, [attempt?.expires_at]);

  const loadAttempt = useCallback(async () => {
    setLoading(true);
    setError("");
    setFatalStatus(null);

    try {
      // Compatibilité avec l'ancienne route /student/quizzes/:quizId/take
      if (!attemptId && quizId) {
        const started = await startQuizAttempt(quizId, { useMock });
        navigate(`/student/attempts/${started.attempt_id}`, {
          replace: true,
          state: { initialAttempt: started },
        });
        return;
      }

      const initialFromState = location.state?.initialAttempt;
      let data;
      if (
        initialFromState &&
        String(initialFromState.attempt_id) === String(attemptId)
      ) {
        data = initialFromState;
      } else {
        data = await getAttempt(attemptId, { useMock });
      }

      if (data.status === "SUBMITTED") {
        navigate(`/student/attempts/${data.attempt_id}/result`, {
          replace: true,
        });
        return;
      }

      setAttempt(data);
      setAnswers(mapSavedAnswers(data.saved_answers));
      setCurrentIndex(0);
    } catch (err) {
      setFatalStatus(err.status || null);
      setError(
        err.status === 403
          ? "Vous n'êtes pas autorisé(e) à accéder à cette tentative."
          : err.message || "Impossible de charger cette tentative."
      );
    } finally {
      setLoading(false);
    }
  }, [attemptId, quizId, location.state, navigate, useMock]);

  useEffect(() => {
    loadAttempt();
  }, [loadAttempt]);

  async function handleSelectChoice(questionId, choiceId) {
    if (!attempt || submitting) return;

    setAnswers((prev) => ({ ...prev, [questionId]: choiceId }));
    setSaveStates((prev) => ({ ...prev, [questionId]: "saving" }));
    setError("");

    try {
      await saveAttemptAnswer(
        attempt.attempt_id,
        { question_id: questionId, selected_choice_id: choiceId },
        { useMock }
      );
      setSaveStates((prev) => ({ ...prev, [questionId]: "saved" }));
    } catch (err) {
      setSaveStates((prev) => ({ ...prev, [questionId]: "error" }));
      setError(
        err.message ||
          "La réponse n'a pas pu être enregistrée sur le serveur. Vérifiez votre connexion."
      );
    }
  }

  const handleSubmit = useCallback(async () => {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setShowConfirmModal(false);
    setError("");

    const payload = (attempt.questions || []).map((q) => ({
      question_id: q.id,
      selected_choice_id: answersRef.current[q.id] ?? null,
    }));

    try {
      const submitted = await submitAttempt(attempt.attempt_id, payload, {
        useMock,
      });
      navigate(
        `/student/attempts/${submitted.attempt_id || attempt.attempt_id}/result`,
        { replace: true }
      );
    } catch (err) {
      setError(err.message || "Erreur lors de la soumission de votre tentative.");
      setSubmitting(false);
      hasAutoSubmittedRef.current = false;
    }
  }, [attempt, navigate, submitting, useMock]);

  const handleTimerExpire = useCallback(() => {
    if (hasAutoSubmittedRef.current) return;
    hasAutoSubmittedRef.current = true;
    handleSubmit();
  }, [handleSubmit]);

  if (loading) {
    return (
      <div className="qa-exam-shell">
        <div className="qa-exam-container">
          <div className="panel-card">
            <LoadingSpinner label="Chargement de votre tentative chronométrée..." />
          </div>
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="qa-exam-shell">
        <div className="qa-exam-container">
          <ErrorMessage
            title={
              fatalStatus === 403 ? "Accès refusé" : "Tentative indisponible"
            }
            message={error || "Impossible de récupérer cette tentative."}
            onRetry={fatalStatus !== 403 ? loadAttempt : undefined}
          />
          <div>
            <Link to="/student/dashboard" className="btn btn-outline">
              <ArrowLeft size={16} aria-hidden="true" />
              Retour au tableau de bord
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const questions = attempt.questions || [];
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.reduce(
    (acc, q) =>
      answers[q.id] !== undefined && answers[q.id] !== null ? acc + 1 : acc,
    0
  );
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  return (
    <div className="qa-exam-shell">
      <div className="qa-exam-container">
        <header className="qa-exam-header">
          <div className="qa-exam-brand">
            <span className="brand-badge-icon">
              <BrandCapIcon />
            </span>
            <div>
              <h1>{attempt.quiz_title}</h1>
              <p>
                Question {currentIndex + 1} sur {questions.length} ·{" "}
                {answeredCount} réponse(s) enregistrée(s)
              </p>
            </div>
          </div>

          <QuizTimer
            expiresAt={attempt.expires_at}
            initialRemainingSeconds={attempt.remaining_seconds}
            onExpire={handleTimerExpire}
          />
        </header>

        {isWarningTime && (
          <div className="qa-error-box" role="alert">
            <div className="qa-error-content">
              <AlertTriangle size={20} className="qa-error-icon" aria-hidden="true" />
              <div>
                <strong>Dernière minute !</strong>
                <p>
                  Votre tentative sera soumise automatiquement lorsque le
                  chronomètre serveur atteindra 00:00.
                </p>
              </div>
            </div>
          </div>
        )}

        <ErrorMessage title="Attention" message={error} />

        <div className="panel-card" style={{ padding: "1.1rem 1.35rem" }}>
          <ProgressBar
            value={answeredCount}
            max={questions.length}
            label="Progression de la tentative"
            sublabel={`${answeredCount} sur ${questions.length} question(s) répondue(s)`}
          />
        </div>

        <div className="qa-exam-layout">
          <div className="qa-exam-main-col">
            <QuestionCard
              question={currentQuestion}
              questionNumber={currentIndex + 1}
              totalQuestions={questions.length}
              selectedChoiceId={
                currentQuestion ? answers[currentQuestion.id] : undefined
              }
              onSelectChoice={handleSelectChoice}
              disabled={submitting}
              saveState={
                currentQuestion ? saveStates[currentQuestion.id] : null
              }
            />

            <div className="qa-exam-controls">
              <button
                type="button"
                className="btn btn-outline"
                disabled={currentIndex === 0 || submitting}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Question précédente
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(questions.length - 1, i + 1)
                    )
                  }
                >
                  Question suivante
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={() => setShowConfirmModal(true)}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Soumettre le quiz
                </button>
              )}
            </div>
          </div>

          <aside className="qa-exam-side-col">
            <QuestionNavigation
              questions={questions}
              currentIndex={currentIndex}
              answers={answers}
              onJump={setCurrentIndex}
            />

            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={submitting}
              onClick={() => setShowConfirmModal(true)}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              {submitting ? "Soumission en cours..." : "Soumettre le quiz"}
            </button>

            <div className="qa-security-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Le délai et la correction sont gérés exclusivement par le
                serveur. Aucune bonne réponse n&apos;est affichée pendant le quiz.
              </span>
            </div>
          </aside>
        </div>
      </div>

      <ConfirmationModal
        isOpen={showConfirmModal}
        title="Confirmer la soumission"
        description="Une fois votre tentative soumise, vous ne pourrez plus modifier vos réponses."
        confirmLabel="Oui, soumettre maintenant"
        cancelLabel="Continuer le quiz"
        loading={submitting}
        onCancel={() => setShowConfirmModal(false)}
        onConfirm={handleSubmit}
      >
        <div className="qa-modal-summary-box">
          <span>
            Questions répondues : <strong>{answeredCount}</strong> /{" "}
            {questions.length}
          </span>
          <span>
            Questions sans réponse :{" "}
            <strong style={{ color: unansweredCount > 0 ? "var(--danger)" : "var(--success)" }}>
              {unansweredCount}
            </strong>
          </span>
        </div>
      </ConfirmationModal>
    </div>
  );
}
