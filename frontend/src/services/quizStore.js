import {
  createQuiz,
  deleteQuiz,
  getTeacherQuizDetail,
  getTeacherQuizzes,
  importOpenTdbQuestions,
  importQuestionsFile,
  togglePublishQuiz,
  updateQuiz,
} from "../api";
import { DEMO_QUIZZES } from "../demoData";

export const QUIZ_CATEGORIES = [
  { value: "Réseaux", label: "🌐 Réseaux" },
  { value: "Bases de données", label: "🗄️ Bases de données" },
  { value: "Algorithmique", label: "🧩 Algorithmique" },
  { value: "Génie logiciel", label: "⚙️ Génie logiciel" },
  { value: "Développement Web", label: "💻 Développement Web" },
  { value: "Systèmes d'exploitation", label: "🖥️ Systèmes d'exploitation" },
  { value: "Sécurité informatique", label: "🛡️ Sécurité informatique" },
  { value: "Intelligence Artificielle", label: "🤖 Intelligence Artificielle" },
  { value: "Autre", label: "📚 Autre" },
];

const DEMO_STORE_KEY = "quizarena_teacher_demo_quizzes_v1";

const DEFAULT_DEMO_DETAILS = {
  1: {
    category: "Réseaux",
    network_grace_seconds: 15,
    total_points: 10,
    created_at: "2026-12-10T09:30:00Z",
    questions: [
      {
        id: 101,
        prompt: "Combien de couches compte le modèle OSI ?",
        difficulty: "EASY",
        points: 2,
        explanation:
          "Le modèle OSI comprend 7 couches : Physique, Liaison, Réseau, Transport, Session, Présentation et Application.",
        choices: [
          { id: 1, label: "5 couches", is_correct: false },
          { id: 2, label: "7 couches", is_correct: true },
          { id: 3, label: "4 couches", is_correct: false },
          { id: 4, label: "6 couches", is_correct: false },
        ],
      },
      {
        id: 102,
        prompt:
          "Quel protocole assure un transport fiable avec contrôle de congestion ?",
        difficulty: "MEDIUM",
        points: 2,
        explanation:
          "TCP garantit la livraison fiable et ordonnée des paquets avec contrôle de congestion, contrairement à UDP.",
        choices: [
          { id: 5, label: "UDP", is_correct: false },
          { id: 6, label: "ICMP", is_correct: false },
          { id: 7, label: "TCP", is_correct: true },
          { id: 8, label: "ARP", is_correct: false },
        ],
      },
      {
        id: 103,
        prompt: "Quelle est la taille d'une adresse IPv6 ?",
        difficulty: "HARD",
        points: 2,
        explanation:
          "Une adresse IPv6 est codée sur 128 bits (contre 32 bits pour IPv4).",
        choices: [
          { id: 9, label: "32 bits", is_correct: false },
          { id: 10, label: "64 bits", is_correct: false },
          { id: 11, label: "256 bits", is_correct: false },
          { id: 12, label: "128 bits", is_correct: true },
        ],
      },
      {
        id: 104,
        prompt: "Quel port TCP est utilisé par défaut pour HTTPS ?",
        difficulty: "EASY",
        points: 2,
        explanation: "HTTPS utilise le port 443 par défaut (HTTP utilise le port 80).",
        choices: [
          { id: 13, label: "80", is_correct: false },
          { id: 14, label: "443", is_correct: true },
          { id: 15, label: "22", is_correct: false },
          { id: 16, label: "8080", is_correct: false },
        ],
      },
      {
        id: 105,
        prompt: "À quelle couche OSI appartient le protocole IP ?",
        difficulty: "MEDIUM",
        points: 2,
        explanation: "IP opère au niveau de la couche 3 (Réseau).",
        choices: [
          { id: 17, label: "Couche 2 (Liaison)", is_correct: false },
          { id: 18, label: "Couche 3 (Réseau)", is_correct: true },
          { id: 19, label: "Couche 4 (Transport)", is_correct: false },
          { id: 20, label: "Couche 7 (Application)", is_correct: false },
        ],
      },
    ],
  },
  2: {
    category: "Bases de données",
    network_grace_seconds: 15,
    total_points: 20,
    created_at: "2026-12-12T14:15:00Z",
    questions: [
      {
        id: 201,
        prompt: "Quelle clause SQL permet de filtrer les groupes après un GROUP BY ?",
        difficulty: "MEDIUM",
        points: 4,
        explanation:
          "HAVING filtre les résultats agrégés, alors que WHERE filtre les lignes avant agrégation.",
        choices: [
          { id: 21, label: "WHERE", is_correct: false },
          { id: 22, label: "HAVING", is_correct: true },
          { id: 23, label: "FILTER", is_correct: false },
          { id: 24, label: "ORDER BY", is_correct: false },
        ],
      },
      {
        id: 202,
        prompt: "Quel type de jointure renvoie toutes les lignes de la table de gauche ?",
        difficulty: "EASY",
        points: 4,
        explanation: "LEFT JOIN conserve toutes les lignes de la table gauche même sans correspondance.",
        choices: [
          { id: 25, label: "INNER JOIN", is_correct: false },
          { id: 26, label: "RIGHT JOIN", is_correct: false },
          { id: 27, label: "LEFT JOIN", is_correct: true },
          { id: 28, label: "CROSS JOIN", is_correct: false },
        ],
      },
      {
        id: 203,
        prompt: "Que garantit la première forme normale (1FN) ?",
        difficulty: "EASY",
        points: 4,
        explanation: "En 1FN, chaque attribut contient uniquement une valeur atomique.",
        choices: [
          { id: 29, label: "Des valeurs atomiques dans chaque colonne", is_correct: true },
          { id: 30, label: "L'absence totale de clés étrangères", is_correct: false },
          { id: 31, label: "Un index unique sur chaque table", is_correct: false },
          { id: 32, label: "Aucune redondance entre tables", is_correct: false },
        ],
      },
      {
        id: 204,
        prompt: "Quelle commande SQL supprime définitivement une table et sa structure ?",
        difficulty: "EASY",
        points: 4,
        explanation: "DROP TABLE supprime la table et toutes ses données.",
        choices: [
          { id: 33, label: "DELETE TABLE", is_correct: false },
          { id: 34, label: "TRUNCATE TABLE", is_correct: false },
          { id: 35, label: "DROP TABLE", is_correct: true },
          { id: 36, label: "REMOVE TABLE", is_correct: false },
        ],
      },
      {
        id: 205,
        prompt: "Que signifie la propriété 'I' dans ACID ?",
        difficulty: "MEDIUM",
        points: 4,
        explanation: "ACID : Atomicité, Cohérence, Isolation, Durabilité.",
        choices: [
          { id: 37, label: "Indexation", is_correct: false },
          { id: 38, label: "Intégrité", is_correct: false },
          { id: 39, label: "Isolation", is_correct: true },
          { id: 40, label: "Immutabilité", is_correct: false },
        ],
      },
    ],
  },
  3: {
    category: "Algorithmique",
    network_grace_seconds: 15,
    total_points: 10,
    created_at: "2026-12-16T11:00:00Z",
    questions: [
      {
        id: 301,
        prompt: "Quelle structure de données utilise le parcours en largeur (BFS) ?",
        difficulty: "EASY",
        points: 2,
        explanation: "BFS explore les sommets par niveaux grâce à une file (FIFO).",
        choices: [
          { id: 41, label: "Une pile (LIFO)", is_correct: false },
          { id: 42, label: "Une file (FIFO)", is_correct: true },
          { id: 43, label: "Un tas binaire", is_correct: false },
          { id: 44, label: "Un arbre AVL", is_correct: false },
        ],
      },
      {
        id: 302,
        prompt:
          "Quel algorithme trouve le plus court chemin dans un graphe à poids positifs ?",
        difficulty: "MEDIUM",
        points: 3,
        explanation: "L'algorithme de Dijkstra calcule les plus courts chemins pour des arêtes positives.",
        choices: [
          { id: 45, label: "Dijkstra", is_correct: true },
          { id: 46, label: "Kruskal", is_correct: false },
          { id: 47, label: "Prim", is_correct: false },
          { id: 48, label: "Tri topologique", is_correct: false },
        ],
      },
      {
        id: 303,
        prompt:
          "Quelle est la complexité d'un parcours DFS sur un graphe représenté par listes d'adjacence ?",
        difficulty: "HARD",
        points: 5,
        explanation: "Chaque sommet et chaque arête est visité au plus une fois : O(V + E).",
        choices: [
          { id: 49, label: "O(V × E)", is_correct: false },
          { id: 50, label: "O(V + E)", is_correct: true },
          { id: 51, label: "O(V²)", is_correct: false },
          { id: 52, label: "O(log V)", is_correct: false },
        ],
      },
    ],
  },
};

function computeTotalPoints(quiz) {
  const qs = Array.isArray(quiz.questions) ? quiz.questions : [];
  if (qs.length > 0 && qs.some((q) => typeof q.points === "number" && q.points > 0)) {
    return qs.reduce(
      (sum, q) => sum + Number(q.points ?? quiz.points_correct ?? 1),
      0
    );
  }
  const drawn =
    Number(quiz.easy_count || 0) +
      Number(quiz.medium_count || 0) +
      Number(quiz.hard_count || 0) ||
    qs.length ||
    Number(quiz.bank_count || 0);
  return Number((drawn * Number(quiz.points_correct || 0)).toFixed(2));
}

function hydrateDemoQuiz(raw) {
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const configuredDraw =
    Number(raw.easy_count || 0) +
    Number(raw.medium_count || 0) +
    Number(raw.hard_count || 0);
  return {
    ...raw,
    category: raw.category || "Autre",
    network_grace_seconds: Number(raw.network_grace_seconds ?? 15),
    bank_count: questions.length,
    drawn_questions_count: configuredDraw > 0 ? configuredDraw : questions.length,
    total_points:
      typeof raw.total_points === "number" && raw.total_points > 0
        ? raw.total_points
        : computeTotalPoints({ ...raw, questions }),
    questions,
  };
}

function loadDemoQuizzes() {
  try {
    const saved = localStorage.getItem(DEMO_STORE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map(hydrateDemoQuiz);
      }
    }
  } catch {
    // Fallback to initial seed data
  }

  const seeded = DEMO_QUIZZES.map((q) => {
    const extra = DEFAULT_DEMO_DETAILS[q.id] || {};
    return hydrateDemoQuiz({
      ...q,
      category: extra.category || "Autre",
      network_grace_seconds: extra.network_grace_seconds ?? 15,
      created_at: extra.created_at || new Date().toISOString(),
      questions: extra.questions || [],
    });
  });
  saveDemoQuizzes(seeded);
  return seeded;
}

function saveDemoQuizzes(list) {
  try {
    localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(list));
  } catch {
    throw new Error(
      "Impossible d'enregistrer dans le stockage local du navigateur (espace plein ou bloqué)."
    );
  }
}

export function shouldUseMock(user, isDemo) {
  return !user || isDemo;
}

function normalizeQuizMeta(q) {
  const localMeta = getLocalMetaMap()[q.id] || {};
  return {
    ...q,
    category: q.category || localMeta.category || "Génie logiciel",
    total_points:
      typeof q.total_points === "number"
        ? q.total_points
        : typeof localMeta.total_points === "number"
        ? localMeta.total_points
        : computeTotalPoints(q),
  };
}

const META_KEY = "quizarena_teacher_quiz_meta_v1";

function getLocalMetaMap() {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) || "{}");
  } catch {
    return {};
  }
}

function setLocalMeta(quizId, meta) {
  try {
    const map = getLocalMetaMap();
    map[quizId] = { ...(map[quizId] || {}), ...meta };
    localStorage.setItem(META_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchTeacherQuizzes(useMock) {
  if (useMock) {
    return loadDemoQuizzes();
  }
  const data = await getTeacherQuizzes();
  return data.map(normalizeQuizMeta);
}

export async function fetchTeacherQuizDetail(quizId, useMock) {
  if (useMock) {
    const found = loadDemoQuizzes().find((q) => String(q.id) === String(quizId));
    if (!found) {
      throw new Error("Quiz introuvable.");
    }
    return found;
  }
  const data = await getTeacherQuizDetail(quizId);
  const meta = getLocalMetaMap()[data.id] || {};
  const questionPoints = meta.questionPoints || {};
  return {
    ...data,
    category: data.category || meta.category || "Génie logiciel",
    total_points:
      typeof meta.total_points === "number"
        ? meta.total_points
        : computeTotalPoints(data),
    questions: (data.questions || []).map((q, idx) => ({
      ...q,
      points:
        typeof q.points === "number"
          ? q.points
          : questionPoints[idx] ?? data.points_correct ?? 1,
    })),
  };
}

export async function saveNewQuiz(payload, useMock) {
  const { category, total_points, ...apiPayload } = payload;

  if (useMock) {
    const list = loadDemoQuizzes();
    const nextId = list.reduce((max, q) => Math.max(max, Number(q.id) || 0), 0) + 1;
    const questions = (apiPayload.questions || []).map((q, idx) => ({
      id: Date.now() + idx,
      prompt: q.prompt,
      difficulty: q.difficulty || "MEDIUM",
      points: Number(q.points ?? apiPayload.points_correct ?? 1),
      explanation: q.explanation || "",
      choices: (q.choices || []).map((c, cIdx) => ({
        id: Date.now() + idx * 100 + cIdx,
        label: c.label,
        is_correct: Boolean(c.is_correct),
      })),
    }));

    const newQuiz = hydrateDemoQuiz({
      id: nextId,
      title: apiPayload.title.trim(),
      description: (apiPayload.description || "").trim(),
      category: category || "Autre",
      duration_minutes: Number(apiPayload.duration_minutes || 15),
      network_grace_seconds: Number(apiPayload.network_grace_seconds ?? 15),
      points_correct: Number(apiPayload.points_correct || 2),
      points_wrong: Number(apiPayload.points_wrong || 0),
      easy_count: Number(apiPayload.easy_count || 0),
      medium_count: Number(apiPayload.medium_count || 0),
      hard_count: Number(apiPayload.hard_count || 0),
      total_points:
        typeof total_points === "number" && total_points > 0
          ? total_points
          : undefined,
      is_published: false,
      participants_count: 0,
      created_at: new Date().toISOString(),
      questions,
    });

    saveDemoQuizzes([newQuiz, ...list]);
    return newQuiz;
  }

  // Prepared for FastAPI: strip extra frontend-only fields until backend adds category/points
  const created = await createQuiz({
    ...apiPayload,
    questions: (apiPayload.questions || []).map((q) => ({
      prompt: q.prompt,
      difficulty: q.difficulty,
      explanation: q.explanation || null,
      choices: q.choices,
    })),
  });
  setLocalMeta(created.id, {
    category,
    total_points,
    questionPoints: (apiPayload.questions || []).map((q) =>
      Number(q.points ?? apiPayload.points_correct ?? 1)
    ),
  });
  return { ...created, category, total_points };
}

export async function saveExistingQuiz(quizId, payload, useMock) {
  const { category, total_points, ...apiPayload } = payload;

  if (useMock) {
    const list = loadDemoQuizzes();
    const exists = list.some((item) => String(item.id) === String(quizId));
    if (!exists) {
      throw new Error("Quiz introuvable. Rechargez la page et réessayez.");
    }
    const updatedList = list.map((item) => {
      if (String(item.id) !== String(quizId)) return item;
      const questions = (apiPayload.questions ?? item.questions ?? []).map(
        (q, idx) => ({
          id: q.id || Date.now() + idx,
          prompt: q.prompt,
          difficulty: q.difficulty || "MEDIUM",
          points: Number(q.points ?? apiPayload.points_correct ?? 1),
          explanation: q.explanation || "",
          choices: (q.choices || []).map((c, cIdx) => ({
            id: c.id || Date.now() + idx * 100 + cIdx,
            label: c.label,
            is_correct: Boolean(c.is_correct),
          })),
        })
      );

      const easyAvailable = questions.filter((q) => q.difficulty === "EASY").length;
      const mediumAvailable = questions.filter((q) => q.difficulty === "MEDIUM").length;
      const hardAvailable = questions.filter((q) => q.difficulty === "HARD").length;

      return hydrateDemoQuiz({
        ...item,
        title: apiPayload.title.trim(),
        description: (apiPayload.description || "").trim(),
        category: category || item.category || "Autre",
        duration_minutes: Number(apiPayload.duration_minutes || item.duration_minutes),
        network_grace_seconds: Number(
          apiPayload.network_grace_seconds ?? item.network_grace_seconds ?? 15
        ),
        points_correct: Number(apiPayload.points_correct ?? item.points_correct ?? 2),
        points_wrong: Number(apiPayload.points_wrong ?? item.points_wrong ?? 0),
        easy_count: Math.min(
          Number(apiPayload.easy_count ?? item.easy_count ?? 0),
          easyAvailable
        ),
        medium_count: Math.min(
          Number(apiPayload.medium_count ?? item.medium_count ?? 0),
          mediumAvailable
        ),
        hard_count: Math.min(
          Number(apiPayload.hard_count ?? item.hard_count ?? 0),
          hardAvailable
        ),
        total_points:
          typeof total_points === "number" && total_points > 0
            ? total_points
            : computeTotalPoints({ ...item, ...apiPayload, questions }),
        questions,
      });
    });

    saveDemoQuizzes(updatedList);
    const updated = updatedList.find((q) => String(q.id) === String(quizId));
    return updated;
  }

  const updated = await updateQuiz(quizId, {
    ...apiPayload,
    questions: (apiPayload.questions || []).map((q) => ({
      prompt: q.prompt,
      difficulty: q.difficulty,
      explanation: q.explanation || null,
      choices: q.choices,
    })),
  });
  setLocalMeta(updated.id, {
    category,
    total_points,
    questionPoints: (apiPayload.questions || []).map((q) =>
      Number(q.points ?? apiPayload.points_correct ?? 1)
    ),
  });
  return { ...updated, category, total_points };
}

export async function removeTeacherQuiz(quizId, useMock) {
  if (useMock) {
    const list = loadDemoQuizzes().filter((q) => String(q.id) !== String(quizId));
    saveDemoQuizzes(list);
    return null;
  }
  return deleteQuiz(quizId);
}

export async function setQuizPublishStatus(quizId, isPublished, useMock) {
  if (useMock) {
    const list = loadDemoQuizzes();
    const target = list.find((q) => String(q.id) === String(quizId));
    if (!target) throw new Error("Quiz introuvable.");
    if (isPublished && (!target.questions || target.questions.length === 0)) {
      throw new Error("Ajoutez au moins une question avant de publier ce quiz.");
    }
    const updatedList = list.map((q) =>
      String(q.id) === String(quizId) ? { ...q, is_published: isPublished } : q
    );
    saveDemoQuizzes(updatedList);
    return updatedList.find((q) => String(q.id) === String(quizId));
  }
  const updated = await togglePublishQuiz(quizId, isPublished);
  return normalizeQuizMeta(updated);
}

export async function appendImportedQuestions(
  quizId,
  validQuestions,
  file,
  useMock
) {
  if (useMock) {
    const list = loadDemoQuizzes();
    let targetQuiz = null;
    const updatedList = list.map((q) => {
      if (String(q.id) !== String(quizId)) return q;
      const newOnes = validQuestions.map((vq, idx) => ({
        id: Date.now() + idx,
        prompt: vq.prompt,
        difficulty: vq.difficulty || "MEDIUM",
        points: Number(vq.points ?? q.points_correct ?? 2),
        explanation: vq.explanation || "",
        choices: vq.choices.map((c, cIdx) => ({
          id: Date.now() + idx * 100 + cIdx,
          label: c.label,
          is_correct: Boolean(c.is_correct),
        })),
      }));
      targetQuiz = hydrateDemoQuiz({
        ...q,
        questions: [...(q.questions || []), ...newOnes],
      });
      return targetQuiz;
    });

    if (!targetQuiz) throw new Error("Quiz introuvable.");
    saveDemoQuizzes(updatedList);
    return {
      total_rows: validQuestions.length,
      imported_count: validQuestions.length,
      rejected_count: 0,
      errors: [],
      quiz: targetQuiz,
    };
  }

  return importQuestionsFile(quizId, file);
}

export async function importOpenTrivia(quizId, amount = 5, useMock) {
  if (useMock) {
    const samples = [
      {
        prompt: "Que signifie l'acronyme REST dans le développement d'API Web ?",
        difficulty: "EASY",
        points: 2,
        explanation: "Representational State Transfer est un style d'architecture pour les API Web.",
        choices: [
          { label: "Representational State Transfer", is_correct: true },
          { label: "Remote Execution Standard Tool", is_correct: false },
          { label: "Relational Entity Storage Table", is_correct: false },
          { label: "Real-time Event Stream Transport", is_correct: false },
        ],
      },
      {
        prompt: "Quel code HTTP indique qu'une ressource a été créée avec succès ?",
        difficulty: "EASY",
        points: 2,
        explanation: "Le code 201 Created confirme la création d'une nouvelle ressource.",
        choices: [
          { label: "200 OK", is_correct: false },
          { label: "201 Created", is_correct: true },
          { label: "204 No Content", is_correct: false },
          { label: "301 Moved Permanently", is_correct: false },
        ],
      },
      {
        prompt: "Quel outil de contrôle de version a été créé par Linus Torvalds ?",
        difficulty: "EASY",
        points: 2,
        explanation: "Git a été créé en 2005 par Linus Torvalds pour le noyau Linux.",
        choices: [
          { label: "Subversion", is_correct: false },
          { label: "Mercurial", is_correct: false },
          { label: "Git", is_correct: true },
          { label: "CVS", is_correct: false },
        ],
      },
      {
        prompt: "Quelle est la complexité moyenne d'une recherche dans une table de hachage ?",
        difficulty: "MEDIUM",
        points: 2,
        explanation: "En moyenne, une table de hachage bien conçue offre un accès en temps constant O(1).",
        choices: [
          { label: "O(1)", is_correct: true },
          { label: "O(log n)", is_correct: false },
          { label: "O(n)", is_correct: false },
          { label: "O(n log n)", is_correct: false },
        ],
      },
      {
        prompt: "Dans Docker, quel fichier décrit les instructions pour construire une image ?",
        difficulty: "EASY",
        points: 2,
        explanation: "Le Dockerfile contient les étapes de build de l'image Docker.",
        choices: [
          { label: "docker-image.json", is_correct: false },
          { label: "Dockerfile", is_correct: true },
          { label: "Container.yaml", is_correct: false },
          { label: "build.env", is_correct: false },
        ],
      },
    ].slice(0, amount);
    const result = await appendImportedQuestions(quizId, samples, null, true);
    return result;
  }
  return importOpenTdbQuestions(quizId, amount);
}

export function formatDifficultyLabel(diff) {
  switch (String(diff || "").toUpperCase()) {
    case "EASY":
      return "Facile";
    case "HARD":
      return "Difficile";
    default:
      return "Moyen";
  }
}

export function getDifficultyBadgeClass(diff) {
  switch (String(diff || "").toUpperCase()) {
    case "EASY":
      return "diff-pill easy";
    case "HARD":
      return "diff-pill hard";
    default:
      return "diff-pill medium";
  }
}
