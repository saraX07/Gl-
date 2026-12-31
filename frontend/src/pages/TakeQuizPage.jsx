import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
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
  startQuizAttempt,
  submitAttempt,
} from "../services/studentApi";

function mapSavedAnswers(savedAnswers) {
  const map = {};
  if (Array.isArray(savedAnswers)) {
    savedAnswers.forEach((item) => {
      if (
        item &&
        item.question_id !== undefined &&
        item.question_id !== null &&
        item.selected_choice_id !== null &&
        item.selected_choice_id !== undefined
      ) {
        map[String(item.question_id)] = String(item.selected_choice_id);
      }
    });
  }
  return map;
}

export default function TakeQuizPage() {
  const { attemptId, quizId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saveStates, setSaveStates] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isWarningTime, setIsWarningTime] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [error, setError] = useState("");
  const [fatalStatus, setFatalStatus] = useState(null);

  const answersRef = useRef(answers);
  const submittingRef = useRef(false);
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Toujours recharger depuis le backend pour restaurer les réponses et remaining_seconds serveur
  const loadAttempt = useCallback(async () => {
    setLoading(true);
    setError("");
    setFatalStatus(null);
    hasAutoSubmittedRef.current = false;

    try {
      if (!attemptId && quizId) {
        const started = await startQuizAttempt(quizId);
        navigate(`/student/attempts/${started.attempt_id}`, { replace: true });
        return;
      }

      const data = await getAttempt(attemptId);
      const status = (data.status || "").toLowerCase();

      if (status === "completed" || status === "submitted") {
        navigate(`/student/attempts/${data.attempt_id}/result`, {
          replace: true,
        });
        return;
      }

      if (status === "expired") {
        setIsExpired(true);
        setAttempt(data);
        setAnswers(mapSavedAnswers(data.saved_answers));
        setError(
          "Cette tentative a expiré. Les réponses ne peuvent plus être modifiées."
        );
        return;
      }

      setAttempt(data);
      setAnswers(mapSavedAnswers(data.saved_answers));
      setIsExpired((data.remaining_seconds ?? 0) <= 0);
      setIsWarningTime(
        (data.remaining_seconds ?? 0) > 0 && (data.remaining_seconds ?? 0) <= 60
      );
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
  }, [attemptId, quizId, navigate]);

  useEffect(() => {
    loadAttempt();
  }, [loadAttempt]);

  const handleTimerTick = useCallback((remainingSec) => {
    setIsWarningTime(remainingSec > 0 && remainingSec <= 60);
  }, []);

  async function handleSelectChoice(questionId, choiceId) {
    if (!attempt || submittingRef.current || isExpired) return;

    const qKey = String(questionId);
    const cVal = String(choiceId);

    setAnswers((prev) => ({ ...prev, [qKey]: cVal }));
    setSaveStates((prev) => ({ ...prev, [qKey]: "saving" }));
    setError("");

    try {
      await saveAttemptAnswer(attempt.attempt_id, {
        question_id: qKey,
        selected_choice_id: cVal,
      });
      setSaveStates((prev) => ({ ...prev, [qKey]: "saved" }));
    } catch (err) {
      setSaveStates((prev) => ({ ...prev, [qKey]: "error" }));
      if (err.status === 409) {
        setIsExpired(true);
      }
      setError(
        err.message ||
          "La réponse n'a pas pu être enregistrée sur le serveur. Vérifiez votre connexion."
      );
    }
  }

  const handleSubmit = useCallback(
    async ({ isAuto = false } = {}) => {
      if (!attempt || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setShowConfirmModal(false);
      setError("");

      const payload = (attempt.questions || []).map((q) => ({
        question_id: q.id,
        selected_choice_id: answersRef.current[String(q.id)] ?? null,
      }));

      try {
        const submitted = await submitAttempt(attempt.attempt_id, payload);
        navigate(
          `/student/attempts/${submitted.attempt_id || attempt.attempt_id}/result`,
          { replace: true }
        );
      } catch (err) {
        submittingRef.current = false;
        setSubmitting(false);
        if (err.status === 409) {
          setIsExpired(true);
        }
        // En mode auto-soumission expirée, on ne relance pas en boucle
        if (!isAuto) {
          hasAutoSubmittedRef.current = false;
        }
        setError(
          err.message || "Erreur lors de la soumission de votre tentative."
        );
      }
    },
    [attempt, navigate]
  );

  const handleTimerExpire = useCallback(() => {
    setIsExpired(true);
    setIsWarningTime(false);
    if (hasAutoSubmittedRef.current || submittingRef.current) return;
    hasAutoSubmittedRef.current = true;
    handleSubmit({ isAuto: true });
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

  if (
    !attempt ||
    (isExpired && (!attempt.questions || attempt.questions.length === 0))
  ) {
    return (
      <div className="qa-exam-shell">
        <div className="qa-exam-container">
          <ErrorMessage
            title={
              fatalStatus === 403
                ? "Accès refusé"
                : isExpired
                  ? "Tentative expirée"
                  : "Tentative indisponible"
            }
            message={error || "Impossible de récupérer cette tentative."}
            onRetry={
              !isExpired && fatalStatus !== 403 ? loadAttempt : undefined
            }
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
      answers[String(q.id)] !== undefined && answers[String(q.id)] !== null
        ? acc + 1
        : acc,
    0
  );
  const unansweredCount = Math.max(0, questions.length - answeredCount);
  const isLocked = submitting || isExpired;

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
            onTick={handleTimerTick}
            onExpire={handleTimerExpire}
          />
        </header>

        {isWarningTime && !isExpired && (
          <div className="qa-error-box" role="alert">
            <div className="qa-error-content">
              <AlertTriangle
                size={20}
                className="qa-error-icon"
                aria-hidden="true"
              />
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
                currentQuestion
                  ? answers[String(currentQuestion.id)]
                  : undefined
              }
              onSelectChoice={handleSelectChoice}
              disabled={isLocked}
              saveState={
                currentQuestion ? saveStates[String(currentQuestion.id)] : null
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
                serveur. Aucune bonne réponse n&apos;est affichée pendant le
                quiz.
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
        onConfirm={() => handleSubmit({ isAuto: false })}
      >
        <div className="qa-modal-summary-box">
          <span>
            Questions répondues : <strong>{answeredCount}</strong> /{" "}
            {questions.length}
          </span>
          <span>
            Questions sans réponse :{" "}
            <strong
              style={{
                color: unansweredCount > 0 ? "var(--danger)" : "var(--success)",
              }}
            >
              {unansweredCount}
            </strong>
          </span>
        </div>
      </ConfirmationModal>
    </div>
  );
}
