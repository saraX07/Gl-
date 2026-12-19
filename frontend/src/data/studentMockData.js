// Données fictives clairement séparées pour le développement UI (Phase 1 uniquement).
// Aucune clé de réponse correcte n'est exposée pendant une tentative en cours.
// Ce module est utilisé uniquement en mode aperçu (démo) ou lorsque le mode mock est actif.

export const MOCK_STUDENT_USER = {
  id: 2,
  full_name: "Sara Benali",
  email: "sara.benali@univ.dz",
  role: "STUDENT",
};

export const MOCK_QUIZZES = [
  {
    id: 1,
    title: "Réseaux : Modèle OSI et TCP/IP",
    description:
      "Évaluation chronométrée sur les 7 couches du modèle OSI, l'encapsulation et les protocoles de transport TCP/UDP.",
    teacher_name: "Dr Karim Haddad",
    duration_minutes: 15,
    drawn_questions_count: 5,
    bank_count: 8,
    points_correct: 2,
    points_wrong: 0.5,
    points_unanswered: 0,
    is_published: true,
    availability_status: "AVAILABLE",
    participants_count: 24,
    easy_count: 2,
    medium_count: 2,
    hard_count: 1,
    active_attempt_id: null,
    instructions: [
      "Le chronomètre démarre dès que vous cliquez sur « Démarrer le quiz » et ne peut pas être mis en pause.",
      "Le temps restant est calculé à partir de l'échéance fixée par le serveur.",
      "Vos réponses sont enregistrées automatiquement au fur et à mesure de votre progression.",
      "En cas de rafraîchissement de la page, votre tentative et vos réponses enregistrées sont restaurées.",
      "À la fin du temps imparti, la tentative est soumise automatiquement.",
      "Une seule réponse est autorisée par question. Les bonnes réponses ne sont jamais affichées pendant l'épreuve.",
    ],
  },
  {
    id: 2,
    title: "Bases de données : SQL & Normalisation",
    description:
      "Requêtes SELECT, jointures (INNER/LEFT JOIN), agrégations GROUP BY/HAVING et formes normales 1NF à 3NF.",
    teacher_name: "Dr Amine Mansouri",
    duration_minutes: 25,
    drawn_questions_count: 10,
    bank_count: 15,
    points_correct: 2,
    points_wrong: 0.5,
    points_unanswered: 0,
    is_published: true,
    availability_status: "AVAILABLE",
    participants_count: 41,
    easy_count: 5,
    medium_count: 5,
    hard_count: 0,
    active_attempt_id: null,
    instructions: [
      "Lisez attentivement chaque requête SQL avant de sélectionner votre réponse.",
      "Une pénalité est appliquée en cas de réponse incorrecte ; laisser une question vide rapporte 0 point.",
      "Le chronomètre serveur fait foi même si vous changez d'onglet ou actualisez la page.",
      "Vérifiez la palette de navigation pour repérer les questions sans réponse avant de soumettre.",
    ],
  },
  {
    id: 3,
    title: "Structures de données : Graphes & Arbres",
    description:
      "Parcours BFS/DFS, arbres binaires de recherche, complexité asymptotique et algorithme de Dijkstra.",
    teacher_name: "Pr Nadia Khelifi",
    duration_minutes: 20,
    drawn_questions_count: 6,
    bank_count: 12,
    points_correct: 3,
    points_wrong: 1,
    points_unanswered: 0,
    is_published: true,
    availability_status: "UPCOMING",
    opens_at: "2026-12-22T09:00:00Z",
    participants_count: 0,
    easy_count: 2,
    medium_count: 2,
    hard_count: 2,
    active_attempt_id: null,
    instructions: [
      "Ce quiz ouvrira prochainement. Revenez à la date indiquée pour démarrer votre tentative.",
    ],
  },
  {
    id: 4,
    title: "Génie Logiciel : UML & Méthodes Agiles",
    description:
      "Diagrammes de cas d'utilisation, de classes et de séquence, rôles Scrum et gestion du backlog produit.",
    teacher_name: "Dr Karim Haddad",
    duration_minutes: 15,
    drawn_questions_count: 5,
    bank_count: 10,
    points_correct: 2,
    points_wrong: 0,
    points_unanswered: 0,
    is_published: true,
    availability_status: "COMPLETED",
    participants_count: 32,
    easy_count: 2,
    medium_count: 2,
    hard_count: 1,
    active_attempt_id: null,
    last_attempt_id: 2,
    instructions: [
      "Aucune pénalité n'est appliquée sur ce quiz d'entraînement.",
      "Vous pouvez consulter vos résultats détaillés depuis l'historique.",
    ],
  },
];

export const MOCK_ATTEMPTS_LIST = [
  {
    attempt_id: 1,
    quiz_id: 1,
    quiz_title: "Réseaux : Modèle OSI et TCP/IP",
    status: "SUBMITTED",
    score: 8,
    max_score: 10,
    percentage: 80,
    rank: 3,
    total_participants: 24,
    submitted_at: "2026-12-18T14:25:00Z",
  },
  {
    attempt_id: 2,
    quiz_id: 4,
    quiz_title: "Génie Logiciel : UML & Méthodes Agiles",
    status: "SUBMITTED",
    score: 9,
    max_score: 10,
    percentage: 90,
    rank: 1,
    total_participants: 32,
    submitted_at: "2026-12-15T10:12:00Z",
  },
];

export const MOCK_DASHBOARD = {
  student_name: "Sara Benali",
  total_available_quizzes: MOCK_QUIZZES.filter(
    (q) => q.availability_status === "AVAILABLE"
  ).length,
  completed_quizzes: MOCK_ATTEMPTS_LIST.length,
  average_score: 85.0,
  recent_attempts: MOCK_ATTEMPTS_LIST,
  available_quizzes: MOCK_QUIZZES.filter(
    (q) =>
      q.availability_status === "AVAILABLE" ||
      q.availability_status === "UPCOMING"
  ),
};

// Questions SANS aucune information de bonne réponse (conforme à la sécurité serveur)
export function createMockActiveAttempt(quizId = 1, attemptId = 101) {
  const numericQuizId = Number(quizId) || 1;
  const quiz =
    MOCK_QUIZZES.find((q) => q.id === numericQuizId) || MOCK_QUIZZES[0];
  const now = Date.now();
  const durationMinutes = quiz.duration_minutes || 15;
  const expiresAt = new Date(now + durationMinutes * 60 * 1000).toISOString();

  return {
    attempt_id: Number(attemptId) || 101,
    quiz_id: quiz.id,
    quiz_title: quiz.title,
    status: "IN_PROGRESS",
    duration_minutes: durationMinutes,
    started_at: new Date(now).toISOString(),
    expires_at: expiresAt,
    remaining_seconds: durationMinutes * 60,
    saved_answers: [],
    questions: [
      {
        id: 101,
        prompt: "Combien de couches comprend le modèle de référence OSI ?",
        difficulty: "EASY",
        choices: [
          { id: 1, label: "5 couches" },
          { id: 2, label: "7 couches" },
          { id: 3, label: "4 couches" },
          { id: 4, label: "6 couches" },
        ],
      },
      {
        id: 102,
        prompt:
          "Quel protocole assure un transport fiable avec contrôle de flux et de congestion ?",
        difficulty: "MEDIUM",
        choices: [
          { id: 5, label: "UDP" },
          { id: 6, label: "ICMP" },
          { id: 7, label: "TCP" },
          { id: 8, label: "ARP" },
        ],
      },
      {
        id: 103,
        prompt: "Quelle est la longueur d'une adresse IPv6 ?",
        difficulty: "HARD",
        choices: [
          { id: 9, label: "32 bits" },
          { id: 10, label: "64 bits" },
          { id: 11, label: "256 bits" },
          { id: 12, label: "128 bits" },
        ],
      },
      {
        id: 104,
        prompt:
          "À quelle couche OSI appartient le routage logique des paquets IP ?",
        difficulty: "EASY",
        choices: [
          { id: 13, label: "Couche Liaison (2)" },
          { id: 14, label: "Couche Réseau (3)" },
          { id: 15, label: "Couche Session (5)" },
          { id: 16, label: "Couche Physique (1)" },
        ],
      },
      {
        id: 105,
        prompt:
          "Quel port par défaut est utilisé par le protocole HTTPS sécurisé ?",
        difficulty: "MEDIUM",
        choices: [
          { id: 17, label: "80" },
          { id: 18, label: "22" },
          { id: 19, label: "443" },
          { id: 20, label: "8080" },
        ],
      },
    ],
  };
}

export const MOCK_RESULTS_BY_ATTEMPT = {
  1: {
    attempt_id: 1,
    quiz_id: 1,
    quiz_title: "Réseaux : Modèle OSI et TCP/IP",
    status: "SUBMITTED",
    results_available: true,
    score: 8,
    max_score: 10,
    success_percentage: 80,
    correct_count: 4,
    wrong_count: 0,
    blank_count: 1,
    total_questions: 5,
    points_correct: 2,
    points_wrong: 0.5,
    points_unanswered: 0,
    duration_minutes: 15,
    elapsed_seconds: 548,
    rank: 3,
    total_participants: 24,
    submitted_at: "2026-12-18T14:25:00Z",
    difficulty_breakdown: [
      { difficulty: "EASY", correct: 2, total: 2 },
      { difficulty: "MEDIUM", correct: 2, total: 2 },
      { difficulty: "HARD", correct: 0, total: 1 },
    ],
    corrections: [
      {
        question_id: 101,
        prompt: "Combien de couches comprend le modèle de référence OSI ?",
        difficulty: "EASY",
        selected_choice_id: 2,
        selected_choice_label: "7 couches",
        correct_choice_id: 2,
        correct_choice_label: "7 couches",
        is_correct: true,
        points_awarded: 2,
        explanation:
          "Le modèle OSI comporte 7 couches : Physique, Liaison, Réseau, Transport, Session, Présentation et Application.",
      },
      {
        question_id: 102,
        prompt:
          "Quel protocole assure un transport fiable avec contrôle de flux et de congestion ?",
        difficulty: "MEDIUM",
        selected_choice_id: 7,
        selected_choice_label: "TCP",
        correct_choice_id: 7,
        correct_choice_label: "TCP",
        is_correct: true,
        points_awarded: 2,
        explanation:
          "TCP est orienté connexion et garantit la fiabilité et l'ordonnancement des segments.",
      },
      {
        question_id: 103,
        prompt: "Quelle est la longueur d'une adresse IPv6 ?",
        difficulty: "HARD",
        selected_choice_id: null,
        selected_choice_label: null,
        correct_choice_id: 12,
        correct_choice_label: "128 bits",
        is_correct: false,
        points_awarded: 0,
        explanation:
          "IPv6 utilise des adresses de 128 bits afin d'augmenter massivement l'espace d'adressage par rapport à IPv4 (32 bits).",
      },
      {
        question_id: 104,
        prompt:
          "À quelle couche OSI appartient le routage logique des paquets IP ?",
        difficulty: "EASY",
        selected_choice_id: 14,
        selected_choice_label: "Couche Réseau (3)",
        correct_choice_id: 14,
        correct_choice_label: "Couche Réseau (3)",
        is_correct: true,
        points_awarded: 2,
        explanation:
          "La couche Réseau gère l'adressage logique IP et le routage entre sous-réseaux.",
      },
      {
        question_id: 105,
        prompt:
          "Quel port par défaut est utilisé par le protocole HTTPS sécurisé ?",
        difficulty: "MEDIUM",
        selected_choice_id: 19,
        selected_choice_label: "443",
        correct_choice_id: 19,
        correct_choice_label: "443",
        is_correct: true,
        points_awarded: 2,
        explanation:
          "HTTPS utilise par défaut le port TCP 443 pour encapsuler HTTP au-dessus de TLS.",
      },
    ],
  },
  2: {
    attempt_id: 2,
    quiz_id: 4,
    quiz_title: "Génie Logiciel : UML & Méthodes Agiles",
    status: "SUBMITTED",
    results_available: true,
    score: 9,
    max_score: 10,
    success_percentage: 90,
    correct_count: 4,
    wrong_count: 1,
    blank_count: 0,
    total_questions: 5,
    points_correct: 2,
    points_wrong: 0,
    points_unanswered: 0,
    duration_minutes: 15,
    elapsed_seconds: 412,
    rank: 1,
    total_participants: 32,
    submitted_at: "2026-12-15T10:12:00Z",
    difficulty_breakdown: [
      { difficulty: "EASY", correct: 2, total: 2 },
      { difficulty: "MEDIUM", correct: 2, total: 2 },
      { difficulty: "HARD", correct: 0, total: 1 },
    ],
    corrections: [
      {
        question_id: 201,
        prompt: "Quel rôle Scrum est responsable de prioriser le Product Backlog ?",
        difficulty: "EASY",
        selected_choice_id: 1,
        selected_choice_label: "Product Owner",
        correct_choice_id: 1,
        correct_choice_label: "Product Owner",
        is_correct: true,
        points_awarded: 2,
        explanation:
          "Le Product Owner maximise la valeur du produit et ordonne le backlog.",
      },
    ],
  },
};

export function getMockResult(attemptId) {
  const numId = Number(attemptId);
  return (
    MOCK_RESULTS_BY_ATTEMPT[numId] || {
      ...MOCK_RESULTS_BY_ATTEMPT[1],
      attempt_id: numId || 1,
    }
  );
}

export const MOCK_LEADERBOARDS_BY_QUIZ = {
  1: {
    quiz_id: 1,
    quiz_title: "Réseaux : Modèle OSI et TCP/IP",
    total_participants: 6,
    average_score: 8.1,
    entries: [
      {
        rank: 1,
        student_id: 10,
        student_name: "Yasmine Boudiaf",
        score: 10,
        max_score: 10,
        percentage: 100,
        elapsed_seconds: 410,
        submitted_at: "2026-12-18T14:15:00Z",
      },
      {
        rank: 2,
        student_id: 11,
        student_name: "Nassim Cherif",
        score: 9,
        max_score: 10,
        percentage: 90,
        elapsed_seconds: 495,
        submitted_at: "2026-12-18T14:20:00Z",
      },
      {
        rank: 3,
        student_id: 2,
        student_name: "Sara Benali",
        score: 8,
        max_score: 10,
        percentage: 80,
        elapsed_seconds: 548,
        submitted_at: "2026-12-18T14:25:00Z",
      },
      {
        rank: 4,
        student_id: 12,
        student_name: "Anis Merabet",
        score: 7.5,
        max_score: 10,
        percentage: 75,
        elapsed_seconds: 615,
        submitted_at: "2026-12-18T14:30:00Z",
      },
      {
        rank: 5,
        student_id: 13,
        student_name: "Lina Messaoudi",
        score: 7,
        max_score: 10,
        percentage: 70,
        elapsed_seconds: 680,
        submitted_at: "2026-12-18T14:38:00Z",
      },
      {
        rank: 6,
        student_id: 14,
        student_name: "Rami Brahimi",
        score: 7,
        max_score: 10,
        percentage: 70,
        elapsed_seconds: 730,
        submitted_at: "2026-12-18T14:44:00Z",
      },
    ],
  },
  2: {
    quiz_id: 2,
    quiz_title: "Bases de données : SQL & Normalisation",
    total_participants: 4,
    average_score: 15.8,
    entries: [
      {
        rank: 1,
        student_id: 15,
        student_name: "Ines Touati",
        score: 19,
        max_score: 20,
        percentage: 95,
        elapsed_seconds: 820,
        submitted_at: "2026-12-17T11:02:00Z",
      },
      {
        rank: 2,
        student_id: 11,
        student_name: "Nassim Cherif",
        score: 17,
        max_score: 20,
        percentage: 85,
        elapsed_seconds: 940,
        submitted_at: "2026-12-17T11:18:00Z",
      },
      {
        rank: 3,
        student_id: 16,
        student_name: "Walid Kaci",
        score: 14,
        max_score: 20,
        percentage: 70,
        elapsed_seconds: 1120,
        submitted_at: "2026-12-17T11:31:00Z",
      },
      {
        rank: 4,
        student_id: 13,
        student_name: "Lina Messaoudi",
        score: 13,
        max_score: 20,
        percentage: 65,
        elapsed_seconds: 1205,
        submitted_at: "2026-12-17T11:42:00Z",
      },
    ],
  },
  4: {
    quiz_id: 4,
    quiz_title: "Génie Logiciel : UML & Méthodes Agiles",
    total_participants: 3,
    average_score: 8.3,
    entries: [
      {
        rank: 1,
        student_id: 2,
        student_name: "Sara Benali",
        score: 9,
        max_score: 10,
        percentage: 90,
        elapsed_seconds: 412,
        submitted_at: "2026-12-15T10:12:00Z",
      },
      {
        rank: 2,
        student_id: 10,
        student_name: "Yasmine Boudiaf",
        score: 8.5,
        max_score: 10,
        percentage: 85,
        elapsed_seconds: 480,
        submitted_at: "2026-12-15T10:19:00Z",
      },
      {
        rank: 3,
        student_id: 14,
        student_name: "Rami Brahimi",
        score: 7.5,
        max_score: 10,
        percentage: 75,
        elapsed_seconds: 560,
        submitted_at: "2026-12-15T10:26:00Z",
      },
    ],
  },
};

export function getMockLeaderboard(quizId) {
  const numId = Number(quizId) || 1;
  return MOCK_LEADERBOARDS_BY_QUIZ[numId] || MOCK_LEADERBOARDS_BY_QUIZ[1];
}
