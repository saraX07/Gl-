// Données d'aperçu utilisées uniquement si le Backend n'est pas encore lancé
export const DEMO_TEACHER = {
  id: 1,
  full_name: "Dr Karim Haddad",
  email: "karim.haddad@univ.dz",
  role: "teacher",
};

export const DEMO_STUDENT = {
  id: 2,
  full_name: "Sara Benali",
  email: "sara.benali@univ.dz",
  role: "student",
};

export const DEMO_QUIZZES = [
  {
    id: 1,
    title: "Réseaux : OSI et TCP/IP",
    description:
      "Évaluation de mi-parcours sur les couches du modèle OSI et la suite TCP/IP.",
    duration_minutes: 15,
    points_correct: 2,
    points_wrong: 0.5,
    easy_count: 2,
    medium_count: 2,
    hard_count: 1,
    drawn_questions_count: 5,
    bank_count: 8,
    is_published: true,
    participants_count: 24,
  },
  {
    id: 2,
    title: "Bases de données : SQL",
    description: "Requêtes SELECT, JOIN, GROUP BY et normalisation.",
    duration_minutes: 25,
    points_correct: 2,
    points_wrong: 0.5,
    easy_count: 5,
    medium_count: 5,
    hard_count: 0,
    drawn_questions_count: 10,
    bank_count: 15,
    is_published: true,
    participants_count: 41,
  },
  {
    id: 3,
    title: "Structures de données : graphes",
    description: "Parcours BFS, DFS et plus court chemin.",
    duration_minutes: 20,
    points_correct: 2,
    points_wrong: 0.5,
    easy_count: 0,
    medium_count: 0,
    hard_count: 0,
    drawn_questions_count: 5,
    bank_count: 5,
    is_published: false,
    participants_count: 0,
  },
];

export const DEMO_ATTEMPT_START = {
  attempt_id: 1,
  quiz_id: 1,
  quiz_title: "Réseaux : OSI et TCP/IP",
  duration_minutes: 15,
  remaining_seconds: 900,
  questions: [
    {
      id: 101,
      prompt: "Combien de couches compte le modèle OSI ?",
      difficulty: "EASY",
      choices: [
        { id: 1, label: "5" },
        { id: 2, label: "7" },
        { id: 3, label: "4" },
        { id: 4, label: "6" },
      ],
    },
    {
      id: 102,
      prompt:
        "Quel protocole assure un transport fiable avec contrôle de congestion ?",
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
      prompt: "Quelle est la taille d'une adresse IPv6 ?",
      difficulty: "HARD",
      choices: [
        { id: 9, label: "32 bits" },
        { id: 10, label: "64 bits" },
        { id: 11, label: "256 bits" },
        { id: 12, label: "128 bits" },
      ],
    },
  ],
};

export const DEMO_RESULT = {
  attempt_id: 1,
  quiz_id: 1,
  quiz_title: "Réseaux : OSI et TCP/IP",
  status: "SUBMITTED",
  score: 15.5,
  max_score: 20,
  success_percentage: 80,
  correct_count: 8,
  wrong_count: 1,
  blank_count: 1,
  total_questions: 10,
  points_correct: 2,
  points_wrong: 0.5,
  duration_minutes: 15,
  elapsed_seconds: 702,
  rank: 3,
  total_participants: 24,
  difficulty_breakdown: [
    { difficulty: "EASY", correct: 4, total: 4 },
    { difficulty: "MEDIUM", correct: 3, total: 4 },
    { difficulty: "HARD", correct: 1, total: 2 },
  ],
  corrections: [
    {
      question_id: 101,
      prompt: "Combien de couches compte le modèle OSI ?",
      difficulty: "EASY",
      selected_choice_id: 2,
      selected_choice_label: "7",
      correct_choice_id: 2,
      correct_choice_label: "7",
      is_correct: true,
      points_awarded: 2,
      explanation:
        "Le modèle OSI comprend 7 couches : Physique, Liaison, Réseau, Transport, Session, Présentation et Application.",
    },
    {
      question_id: 102,
      prompt:
        "Quel protocole assure un transport fiable avec contrôle de congestion ?",
      difficulty: "MEDIUM",
      selected_choice_id: 5,
      selected_choice_label: "UDP",
      correct_choice_id: 7,
      correct_choice_label: "TCP",
      is_correct: false,
      points_awarded: -0.5,
      explanation:
        "TCP garantit la livraison fiable et ordonnée des paquets avec contrôle de congestion, contrairement à UDP.",
    },
    {
      question_id: 103,
      prompt: "Quelle est la taille d'une adresse IPv6 ?",
      difficulty: "HARD",
      selected_choice_id: null,
      selected_choice_label: null,
      correct_choice_id: 12,
      correct_choice_label: "128 bits",
      is_correct: false,
      points_awarded: 0,
      explanation:
        "Une adresse IPv6 est codée sur 128 bits (contre 32 bits pour IPv4).",
    },
  ],
};

export const DEMO_ATTEMPTS_LIST = [
  {
    attempt_id: 1,
    quiz_id: 1,
    quiz_title: "Réseaux : OSI et TCP/IP",
    status: "SUBMITTED",
    score: 15.5,
    max_score: 20,
    rank: 3,
    total_participants: 24,
  },
  {
    attempt_id: 2,
    quiz_id: 2,
    quiz_title: "Bases de données : SQL",
    status: "SUBMITTED",
    score: 18,
    max_score: 20,
    rank: 2,
    total_participants: 41,
  },
];

export const DEMO_LEADERBOARD = {
  quiz_id: 1,
  quiz_title: "Réseaux : OSI et TCP/IP",
  total_participants: 5,
  average_score: 16.4,
  entries: [
    {
      rank: 1,
      student_id: 10,
      student_name: "Yasmine Boudiaf",
      score: 19,
      max_score: 20,
      elapsed_seconds: 540,
    },
    {
      rank: 2,
      student_id: 11,
      student_name: "Nassim Cherif",
      score: 18,
      max_score: 20,
      elapsed_seconds: 610,
    },
    {
      rank: 3,
      student_id: 2,
      student_name: "Sara Benali",
      score: 15.5,
      max_score: 20,
      elapsed_seconds: 702,
    },
    {
      rank: 4,
      student_id: 12,
      student_name: "Anis Merabet",
      score: 15,
      max_score: 20,
      elapsed_seconds: 730,
    },
    {
      rank: 5,
      student_id: 13,
      student_name: "Lina Messaoudi",
      score: 14.5,
      max_score: 20,
      elapsed_seconds: 790,
    },
  ],
};
