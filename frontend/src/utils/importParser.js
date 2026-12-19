const DIFFICULTY_MAP = {
  easy: "EASY",
  facile: "EASY",
  medium: "MEDIUM",
  moyen: "MEDIUM",
  moyenne: "MEDIUM",
  hard: "HARD",
  difficile: "HARD",
};

function normalizeDifficulty(raw) {
  if (!raw) return null;
  return DIFFICULTY_MAP[String(raw).trim().toLowerCase()] || null;
}

function resolveCorrectIndex(correctRaw, options) {
  const val = String(correctRaw || "").trim();
  if (!val) return null;

  const letterMap = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 5 };
  const low = val.toLowerCase();
  if (low in letterMap && letterMap[low] < options.length) {
    return letterMap[low];
  }

  if (/^\d+$/.test(val)) {
    const idx = parseInt(val, 10) - 1;
    if (idx >= 0 && idx < options.length) return idx;
  }

  const found = options.findIndex((opt) => opt.trim().toLowerCase() === low);
  return found >= 0 ? found : null;
}

function parseCsvLine(line, delimiter) {
  const cells = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseCsvQuestions(content) {
  const cleaned = content.replace(/^\uFEFF/, "").trim();
  if (!cleaned) {
    return {
      format: "CSV",
      totalRows: 0,
      validQuestions: [],
      errors: [{ rowNumber: 0, reason: "Le fichier CSV est vide.", rawPreview: "" }],
    };
  }

  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      format: "CSV",
      totalRows: 0,
      validQuestions: [],
      errors: [
        {
          rowNumber: 1,
          reason:
            "Le fichier CSV doit contenir une ligne d'en-têtes suivie d'au moins une question.",
          rawPreview: lines[0]?.slice(0, 80) || "",
        },
      ],
    };
  }

  const sample = lines[0];
  const delimiter =
    (sample.match(/;/g) || []).length > (sample.match(/,/g) || []).length
      ? ";"
      : ",";
  const headers = parseCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());

  const validQuestions = [];
  const errors = [];
  let totalRows = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const rowNumber = i + 1;
    const values = parseCsvLine(lines[i], delimiter);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = (values[idx] || "").trim();
    });

    if (!Object.values(row).some(Boolean)) continue;
    totalRows += 1;

    const prompt = row.prompt || row.question || row.enonce || "";
    const diffRaw = row.difficulty || row.difficulte || "";
    const correctRaw = row.correct || row.reponse || "";
    const pointsRaw = row.points || row.score || "";
    const explanation = row.explanation || row.explication || "";

    const options = [
      "choice_a",
      "choice_b",
      "choice_c",
      "choice_d",
      "choice_e",
      "choice_f",
      "a",
      "b",
      "c",
      "d",
    ]
      .map((col) => row[col] || "")
      .filter(Boolean);

    const rawPreview = (prompt || lines[i]).slice(0, 70);

    if (prompt.length < 3) {
      errors.push({
        rowNumber,
        reason: "Énoncé manquant ou trop court (< 3 caractères).",
        rawPreview,
      });
      continue;
    }

    const difficulty = diffRaw ? normalizeDifficulty(diffRaw) : "MEDIUM";
    if (!difficulty) {
      errors.push({
        rowNumber,
        reason: `Difficulté invalide ('${diffRaw}'). Valeurs attendues : facile, moyen, difficile.`,
        rawPreview,
      });
      continue;
    }

    if (options.length < 2) {
      errors.push({
        rowNumber,
        reason: "Il faut au moins 2 propositions de réponse (choice_a, choice_b...).",
        rawPreview,
      });
      continue;
    }

    const correctIdx = resolveCorrectIndex(correctRaw, options);
    if (correctIdx === null) {
      errors.push({
        rowNumber,
        reason: `Bonne réponse introuvable ou invalide ('${correctRaw}'). Utilisez A/B/C/D, 1/2/3/4 ou le texte exact.`,
        rawPreview,
      });
      continue;
    }

    const parsedPoints = pointsRaw ? Number(pointsRaw) : 2;
    if (Number.isNaN(parsedPoints) || parsedPoints <= 0) {
      errors.push({
        rowNumber,
        reason: `Nombre de points invalide ('${pointsRaw}'). Utilisez un nombre positif.`,
        rawPreview,
      });
      continue;
    }

    validQuestions.push({
      rowNumber,
      prompt,
      difficulty,
      points: parsedPoints,
      explanation,
      choices: options.map((label, idx) => ({
        label,
        is_correct: idx === correctIdx,
      })),
    });
  }

  return { format: "CSV", totalRows, validQuestions, errors };
}

export function parseJsonQuestions(content) {
  let data;
  try {
    data = JSON.parse(content.replace(/^\uFEFF/, ""));
  } catch (err) {
    return {
      format: "JSON",
      totalRows: 0,
      validQuestions: [],
      errors: [
        {
          rowNumber: 0,
          reason: `JSON invalide : ${err.message}`,
          rawPreview: content.slice(0, 80),
        },
      ],
    };
  }

  if (!Array.isArray(data)) {
    return {
      format: "JSON",
      totalRows: 0,
      validQuestions: [],
      errors: [
        {
          rowNumber: 0,
          reason: "Le fichier JSON doit contenir un tableau ([ ... ]) de questions.",
          rawPreview: typeof data,
        },
      ],
    };
  }

  const validQuestions = [];
  const errors = [];

  data.forEach((item, idx) => {
    const rowNumber = idx + 1;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      errors.push({
        rowNumber,
        reason: "Élément invalide : un objet JSON est attendu.",
        rawPreview: String(item).slice(0, 70),
      });
      return;
    }

    const prompt = String(item.prompt || item.question || item.enonce || "").trim();
    const diffRaw = String(item.difficulty || item.difficulte || "").trim();
    const rawPreview = prompt.slice(0, 70);

    if (prompt.length < 3) {
      errors.push({
        rowNumber,
        reason: "Énoncé manquant ou trop court (< 3 caractères).",
        rawPreview,
      });
      return;
    }

    const difficulty = diffRaw ? normalizeDifficulty(diffRaw) : "MEDIUM";
    if (!difficulty) {
      errors.push({
        rowNumber,
        reason: `Difficulté invalide ('${diffRaw}'). Valeurs attendues : easy/facile, medium/moyen, hard/difficile.`,
        rawPreview,
      });
      return;
    }

    const rawChoices = item.choices || item.options || [];
    if (!Array.isArray(rawChoices) || rawChoices.length < 2) {
      errors.push({
        rowNumber,
        reason: "Le champ 'choices' doit contenir au moins 2 propositions.",
        rawPreview,
      });
      return;
    }

    let choices = [];
    let validItem = true;

    if (rawChoices.every((c) => c && typeof c === "object")) {
      for (const c of rawChoices) {
        const label = String(c.label || c.text || "").trim();
        if (!label) {
          validItem = false;
          break;
        }
        choices.push({ label, is_correct: Boolean(c.is_correct) });
      }
    } else {
      const options = rawChoices.map((c) => String(c || "").trim()).filter(Boolean);
      const correctIdx = resolveCorrectIndex(
        item.correct || item.reponse || "",
        options
      );
      if (options.length < 2 || correctIdx === null) {
        validItem = false;
      } else {
        choices = options.map((label, i) => ({
          label,
          is_correct: i === correctIdx,
        }));
      }
    }

    const correctCount = choices.filter((c) => c.is_correct).length;
    if (!validItem || correctCount !== 1) {
      errors.push({
        rowNumber,
        reason:
          "Propositions invalides : exactement une bonne réponse doit être indiquée.",
        rawPreview,
      });
      return;
    }

    const parsedPoints = item.points !== undefined ? Number(item.points) : 2;
    if (Number.isNaN(parsedPoints) || parsedPoints <= 0) {
      errors.push({
        rowNumber,
        reason: `Nombre de points invalide ('${item.points}').`,
        rawPreview,
      });
      return;
    }

    validQuestions.push({
      rowNumber,
      prompt,
      difficulty,
      points: parsedPoints,
      explanation: String(item.explanation || item.explication || "").trim(),
      choices,
    });
  });

  return { format: "JSON", totalRows: data.length, validQuestions, errors };
}

export function parseQuestionsContent(filename, content) {
  const lower = String(filename || "").toLowerCase();
  if (lower.endsWith(".json")) {
    return parseJsonQuestions(content);
  }
  if (lower.endsWith(".csv")) {
    return parseCsvQuestions(content);
  }
  return {
    format: "INCONNU",
    totalRows: 0,
    validQuestions: [],
    errors: [
      {
        rowNumber: 0,
        reason: "Format non supporté. Importez un fichier .csv ou .json.",
        rawPreview: filename,
      },
    ],
  };
}

export const SAMPLE_CSV_CONTENT = `prompt;difficulty;points;choice_a;choice_b;choice_c;choice_d;correct;explanation
Quel protocole traduit un nom de domaine en adresse IP ?;facile;2;DNS;FTP;SSH;SMTP;A;DNS résout les noms de domaine en adresses IP.
Quelle est la complexité d'une recherche dichotomique ?;moyen;3;O(n);O(log n);O(n²);O(1);B;À chaque étape l'espace de recherche est divisé par 2.
Question trop courte?;difficile;2;Oui;Non;;;Z;Ligne volontairement invalide pour tester le validateur.
Que signifie UML en génie logiciel ?;facile;2;Unified Modeling Language;Universal Machine Logic;User Module Layer;Unique Method Link;A;UML est un langage standard de modélisation orientée objet.`;

export const SAMPLE_JSON_CONTENT = JSON.stringify(
  [
    {
      prompt: "Quel motif de conception garantit qu'une classe n'a qu'une seule instance ?",
      difficulty: "EASY",
      points: 2,
      explanation: "Le pattern Singleton restreint l'instanciation d'une classe à un unique objet.",
      choices: [
        { label: "Observer", is_correct: false },
        { label: "Singleton", is_correct: true },
        { label: "Factory", is_correct: false },
        { label: "Adapter", is_correct: false },
      ],
    },
    {
      prompt: "Quelle commande Git permet de fusionner une branche dans la branche courante ?",
      difficulty: "EASY",
      points: 2,
      explanation: "git merge intègre l'historique d'une autre branche dans la branche active.",
      choices: [
        { label: "git clone", is_correct: false },
        { label: "git push", is_correct: false },
        { label: "git merge", is_correct: true },
        { label: "git status", is_correct: false },
      ],
    },
    {
      prompt: "À quoi sert un test unitaire en génie logiciel ?",
      difficulty: "MEDIUM",
      points: 3,
      explanation: "Les tests unitaires vérifient le bon fonctionnement d'une unité isolée de code.",
      choices: [
        { label: "Vérifier isolément une fonction ou une classe", is_correct: true },
        { label: "Déployer automatiquement sur un serveur", is_correct: false },
        { label: "Compiler le projet en production", is_correct: false },
        { label: "Styliser l'interface utilisateur", is_correct: false },
      ],
    },
  ],
  null,
  2
);
